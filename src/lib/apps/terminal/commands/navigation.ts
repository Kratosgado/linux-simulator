import { VfsError, type FsNode } from '../../../vfs/types.js';
import { resolvePath, collapseTilde, joinPath, basename, dirname } from '../../../vfs/path-utils.js';
import { formatMode } from '../../../vfs/permissions.js';
import type { VirtualFileSystem } from '../../../vfs/filesystem.js';
import type { CommandHandler, OutputLine } from '../types.js';

const HOME = '/home/student';

function esc(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fmtDate(ts: number): string {
	return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

function fmtSize(node: FsNode): string {
	if (node.type === 'file') return String(node.content.length);
	return '4096';
}

function colorName(name: string, node: FsNode): string {
	if (node.type === 'dir') return `<span class="ls-dir">${esc(name)}</span>`;
	if (node.mode & 0o111) return `<span class="ls-exec">${esc(name)}</span>`;
	return esc(name);
}

function longLine(name: string, node: FsNode): string {
	const mode = formatMode(node.type, node.mode);
	const owner = node.owner.padEnd(8);
	const group = node.group.padEnd(8);
	const size = fmtSize(node).padStart(6);
	const date = fmtDate(node.modifiedAt);
	const colored = colorName(name, node);
	return `${mode}  ${owner} ${group} ${size}  ${date}  ${colored}`;
}

export const pwd: CommandHandler = (_args, ctx) => ({
	output: [{ text: ctx.cwd }],
	exitCode: 0
});

export const cd: CommandHandler = (args, ctx) => {
	const target = args[0] ?? HOME;
	const abs = resolvePath(ctx.cwd, target);
	try {
		const node = ctx.fs.stat(abs);
		if (node.type !== 'dir')
			return { output: [{ text: `cd: ${args[0]}: Not a directory`, class: 'error' }], exitCode: 1 };
		ctx.setCwd(abs);
		return { output: [], exitCode: 0 };
	} catch {
		return { output: [{ text: `cd: ${target}: No such file or directory`, class: 'error' }], exitCode: 1 };
	}
};

export const ls: CommandHandler = (args, ctx) => {
	const flags = new Set<string>();
	const paths: string[] = [];
	for (const a of args) {
		if (a.startsWith('-')) for (const c of a.slice(1)) flags.add(c);
		else paths.push(a);
	}
	const showHidden = flags.has('a') || flags.has('A');
	const longFmt = flags.has('l');
	const target = paths[0] ?? ctx.cwd;
	const abs = resolvePath(ctx.cwd, target);

	try {
		const node = ctx.fs.stat(abs);
		const out: OutputLine[] = [];

		if (node.type === 'file') {
			out.push(longFmt ? { text: longLine(basename(abs), node), html: true } : { text: basename(abs) });
			return { output: out, exitCode: 0 };
		}

		let entries = ctx.fs.readdir(abs, ctx.permCtx);
		if (!showHidden) entries = entries.filter((e) => !e.name.startsWith('.'));
		entries.sort((a, b) => {
			if (a.node.type !== b.node.type) return a.node.type === 'dir' ? -1 : 1;
			return a.name.localeCompare(b.name);
		});

		if (longFmt) {
			out.push({ text: `total ${entries.length}` });
			if (showHidden) {
				out.push({ text: longLine('.', node), html: true });
				if (abs !== '/') {
					const parent = ctx.fs.stat(dirname(abs));
					out.push({ text: longLine('..', parent), html: true });
				}
			}
			for (const { name, node: n } of entries) {
				out.push({ text: longLine(name, n), html: true });
			}
		} else {
			if (entries.length === 0) return { output: [], exitCode: 0 };
			out.push({ text: entries.map((e) => colorName(e.name, e.node)).join('  '), html: true });
		}
		return { output: out, exitCode: 0 };
	} catch (e) {
		const msg = e instanceof VfsError ? e.message : String(e);
		return { output: [{ text: `ls: ${msg}`, class: 'error' }], exitCode: 1 };
	}
};

function buildTree(
	fs: VirtualFileSystem,
	path: string,
	prefix: string,
	lines: string[]
): void {
	let entries: Array<{ name: string; node: FsNode }>;
	try {
		entries = fs.readdir(path);
	} catch {
		return;
	}
	entries = entries.filter((e) => !e.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name));
	for (let i = 0; i < entries.length; i++) {
		const { name, node } = entries[i];
		const isLast = i === entries.length - 1;
		const connector = isLast ? '└── ' : '├── ';
		lines.push(prefix + connector + esc(name));
		if (node.type === 'dir') {
			buildTree(fs, joinPath(path, name), prefix + (isLast ? '    ' : '│   '), lines);
		}
	}
}
export const tree: CommandHandler = (args, ctx) => {
	const target = args[0] ?? ctx.cwd;
	const abs = resolvePath(ctx.cwd, target);
	try {
		ctx.fs.stat(abs);
	} catch {
		return { output: [{ text: `tree: ${target}: No such file or directory`, class: 'error' }], exitCode: 1 };
	}
	const lines: string[] = [esc(target === ctx.cwd ? '.' : target)];
	buildTree(ctx.fs, abs, '', lines);
	return { output: lines.map((t) => ({ text: t, html: true })), exitCode: 0 };
};

export const find: CommandHandler = (args, ctx) => {
	const positional: string[] = [];
	const flags: Record<string, string> = {};
	for (let i = 0; i < args.length; i++) {
		if (args[i] === '-name' && args[i + 1]) { flags.name = args[++i]; }
		else if (args[i] === '-type' && args[i + 1]) { flags.type = args[++i]; }
		else positional.push(args[i]);
	}
	const target = positional[0] ?? ctx.cwd;
	const abs = resolvePath(ctx.cwd, target);
	const results: string[] = [];

	function walk(path: string) {
		let entries: Array<{ name: string; node: FsNode }>;
		try { entries = ctx.fs.readdir(path); } catch { return; }
		for (const { name, node } of entries) {
			const fullPath = joinPath(path, name);
			const matchType = !flags.type || (flags.type === 'f' ? node.type === 'file' : node.type === 'dir');
			const matchName = !flags.name || globMatch(name, flags.name);
			if (matchType && matchName) results.push(fullPath);
			if (node.type === 'dir') walk(fullPath);
		}
	}

	function globMatch(str: string, pattern: string): boolean {
		const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
		return new RegExp(`^${escaped}$`).test(str);
	}

	try {
		const root = ctx.fs.stat(abs);
		if (root.type === 'dir') {
			const matchType = !flags.type || flags.type === 'd';
			const matchName = !flags.name || globMatch(basename(abs) || '.', flags.name);
			if (matchType && matchName) results.push(abs);
			walk(abs);
		} else {
			results.push(abs);
		}
	} catch {
		return { output: [{ text: `find: '${target}': No such file or directory`, class: 'error' }], exitCode: 1 };
	}

	return { output: results.map((t) => ({ text: t })), exitCode: 0 };
};

export const file: CommandHandler = (args, ctx) => {
	if (!args[0]) return { output: [{ text: 'Usage: file <path>', class: 'error' }], exitCode: 1 };
	const abs = resolvePath(ctx.cwd, args[0]);
	try {
		const node = ctx.fs.stat(abs);
		const desc =
			node.type === 'dir'
				? 'directory'
				: node.content.startsWith('#!')
					? `${esc(abs)}: ASCII text, with script`
					: `${esc(abs)}: ASCII text`;
		return { output: [{ text: node.type === 'dir' ? `${esc(abs)}: directory` : desc, html: true }], exitCode: 0 };
	} catch {
		return { output: [{ text: `file: ${args[0]}: No such file or directory`, class: 'error' }], exitCode: 1 };
	}
};
