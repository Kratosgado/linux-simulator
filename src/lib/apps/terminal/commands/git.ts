import { resolvePath } from '../../../vfs/path-utils.js';
import type { CommandHandler, OutputLine } from '../types.js';

interface GitRepo {
	initialized: boolean;
	staged: string[];
	commits: Array<{ hash: string; message: string; author: string; date: string }>;
	modified: string[];
	branch: string;
}

const repos: Record<string, GitRepo> = {};

function getRepo(cwd: string): GitRepo | null {
	return repos[cwd] ?? null;
}

function randomHash(): string {
	return Math.random().toString(16).slice(2, 9);
}

function ensureRepo(cwd: string): GitRepo | null {
	return repos[cwd] ?? null;
}

export const git: CommandHandler = (args, ctx) => {
	const sub = args[0];

	if (!sub) {
		return {
			output: [
				{ text: 'usage: git <command> [<args>]', class: 'error' },
				{ text: '  init, status, add, commit, log, diff', class: 'tip' }
			],
			exitCode: 1
		};
	}

	if (sub === 'init') {
		repos[ctx.cwd] = {
			initialized: true,
			staged: [],
			commits: [],
			modified: [],
			branch: 'main'
		};
		return {
			output: [{ text: `Initialized empty Git repository in ${ctx.cwd}/.git/`, class: 'success' }],
			exitCode: 0
		};
	}

	const repo = ensureRepo(ctx.cwd);

	if (!repo) {
		return {
			output: [{ text: 'fatal: not a git repository (or any of the parent directories): .git', class: 'error' }],
			exitCode: 128
		};
	}

	if (sub === 'status') {
		const out: OutputLine[] = [
			{ text: `On branch ${repo.branch}` }
		];
		if (repo.commits.length === 0) {
			out.push({ text: 'No commits yet' });
		}
		if (repo.staged.length === 0 && repo.modified.length === 0) {
			out.push({ text: 'nothing to commit, working tree clean', class: 'success' });
			return { output: out, exitCode: 0 };
		}
		if (repo.staged.length > 0) {
			out.push({ text: '' });
			out.push({ text: 'Changes to be committed:' });
			out.push({ text: '  (use "git restore --staged <file>..." to unstage)', class: 'tip' });
			for (const f of repo.staged) {
				out.push({ text: `\tnew file:   ${f}`, class: 'success' });
			}
		}
		if (repo.modified.length > 0) {
			out.push({ text: '' });
			out.push({ text: 'Changes not staged for commit:' });
			for (const f of repo.modified) {
				out.push({ text: `\tmodified:   ${f}`, class: 'error' });
			}
		}
		return { output: out, exitCode: 0 };
	}

	if (sub === 'add') {
		const targets = args.slice(1);
		if (!targets.length) {
			return {
				output: [{ text: 'Nothing specified, nothing added.', class: 'error' }],
				exitCode: 1
			};
		}
		const out: OutputLine[] = [];
		for (const t of targets) {
			if (t === '.') {
				const entries = ctx.fs.readdir(ctx.cwd);
				for (const { name } of entries) {
					if (!repo.staged.includes(name)) repo.staged.push(name);
				}
				repo.modified = [];
				out.push({ text: 'Added all files to staging area.', class: 'success' });
			} else {
				const abs = resolvePath(ctx.cwd, t);
				try {
					ctx.fs.stat(abs);
					if (!repo.staged.includes(t)) repo.staged.push(t);
					repo.modified = repo.modified.filter((f) => f !== t);
					out.push({ text: `Added ${t}` });
				} catch {
					out.push({ text: `error: pathspec '${t}' did not match any files`, class: 'error' });
				}
			}
		}
		return { output: out, exitCode: 0 };
	}

	if (sub === 'commit') {
		let message: string | null = null;
		for (let i = 1; i < args.length; i++) {
			if (args[i] === '-m' && args[i + 1]) {
				message = args[++i];
			}
		}
		if (!message) {
			return {
				output: [{ text: 'error: switch `m\' requires a value', class: 'error' }],
				exitCode: 1
			};
		}
		if (repo.staged.length === 0) {
			return {
				output: [{ text: 'nothing to commit (use "git add" to stage changes)', class: 'error' }],
				exitCode: 1
			};
		}
		const hash = randomHash();
		const author = ctx.env.USER ?? 'student';
		const dateStr = new Date().toString();
		repo.commits.unshift({ hash, message, author, date: dateStr });
		const files = [...repo.staged];
		repo.staged = [];
		return {
			output: [
				{ text: `[${repo.branch} (root-commit) ${hash}] ${message}`, class: 'success' },
				{ text: ` ${files.length} file${files.length !== 1 ? 's' : ''} changed` }
			],
			exitCode: 0
		};
	}

	if (sub === 'log') {
		if (repo.commits.length === 0) {
			return {
				output: [{ text: 'fatal: your current branch has no commits yet', class: 'error' }],
				exitCode: 128
			};
		}
		const out: OutputLine[] = [];
		for (const c of repo.commits) {
			out.push({ text: `commit ${c.hash}`, class: 'success' });
			out.push({ text: `Author: ${c.author} <${c.author}@linux-sim>` });
			out.push({ text: `Date:   ${c.date}` });
			out.push({ text: '' });
			out.push({ text: `    ${c.message}` });
			out.push({ text: '' });
		}
		return { output: out, exitCode: 0 };
	}

	if (sub === 'diff') {
		if (repo.modified.length === 0 && repo.staged.length === 0) {
			return { output: [], exitCode: 0 };
		}
		const out: OutputLine[] = [];
		const files = [...new Set([...repo.modified, ...repo.staged])];
		for (const f of files) {
			out.push({ text: `diff --git a/${f} b/${f}` });
			out.push({ text: `--- a/${f}` });
			out.push({ text: `+++ b/${f}` });
			out.push({ text: `@@ -0,0 +1,1 @@` });
			out.push({ text: `+<simulated changes to ${f}>`, class: 'success' });
		}
		return { output: out, exitCode: 0 };
	}

	if (sub === 'branch') {
		const newBranch = args[1];
		if (newBranch) {
			return {
				output: [{ text: `Created branch '${newBranch}' (simulated)`, class: 'success' }],
				exitCode: 0
			};
		}
		return {
			output: [{ text: `* ${repo.branch}`, class: 'success' }],
			exitCode: 0
		};
	}

	if (sub === 'checkout') {
		const target = args[1];
		if (!target) {
			return { output: [{ text: 'error: no branch specified', class: 'error' }], exitCode: 1 };
		}
		if (args.includes('-b')) {
			const newBranch = args[args.indexOf('-b') + 1];
			if (newBranch) {
				repo.branch = newBranch;
				return {
					output: [{ text: `Switched to a new branch '${newBranch}'`, class: 'success' }],
					exitCode: 0
				};
			}
		}
		repo.branch = target;
		return {
			output: [{ text: `Switched to branch '${target}'`, class: 'success' }],
			exitCode: 0
		};
	}

	if (sub === 'clone') {
		const url = args[1];
		if (!url) {
			return { output: [{ text: 'error: you must specify a repository to clone', class: 'error' }], exitCode: 1 };
		}
		const dirName = url.split('/').pop()?.replace(/\.git$/, '') ?? 'repo';
		return {
			output: [
				{ text: `Cloning into '${dirName}'...` },
				{ text: 'remote: Enumerating objects: 3, done. (simulated)' },
				{ text: 'remote: Counting objects: 100% (3/3), done.' },
				{ text: 'Unpacking objects: 100% (3/3), done.', class: 'success' }
			],
			exitCode: 0
		};
	}

	return {
		output: [{ text: `git: '${sub}' is not a git command. See 'git --help'.`, class: 'error' }],
		exitCode: 1
	};
};
