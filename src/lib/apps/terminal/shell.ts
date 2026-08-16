import { resolvePath } from '../../vfs/path-utils.js';
import type { CommandContext, CommandHandler, CommandResult, OutputLine } from './types.js';
import { pwd, cd, ls, tree, find, file } from './commands/navigation.js';
import { mkdir, touch, rm, rmdir, cp, mv } from './commands/files.js';
import { cat, head, tail, echo, grep, wc, sort, uniq } from './commands/content.js';
import {
	whoami, id, date, hostname, uname, df, ps, top, historyCmd,
	clear, help, exitCmd, nano, chmod, chown, sudo, man
} from './commands/system.js';

// ── Registry ─────────────────────────────────────────────────────────────────

const COMMANDS: Record<string, CommandHandler> = {
	pwd, cd, ls, tree, find, file,
	mkdir, touch, rm, rmdir, cp, mv,
	cat, head, tail, echo, grep, wc, sort, uniq,
	whoami, id, date, hostname, uname, df, ps, top,
	history: historyCmd, clear, help, exit: exitCmd, nano, chmod, chown, sudo, man,
	// aliases
	ll: (args, ctx) => ls(['-la', ...args], ctx),
	la: (args, ctx) => ls(['-a', ...args], ctx),
	more: (args, ctx) => cat(args, ctx),
	less: (args, ctx) => cat(args, ctx),
	dir: (args, ctx) => ls(args, ctx),
	md: (args, ctx) => mkdir(['-p', ...args], ctx)
};

const PIPE_WHITELIST = new Set(['cat', 'grep', 'wc', 'sort', 'head', 'tail', 'uniq']);

// ── Tokenizer ─────────────────────────────────────────────────────────────────

export function tokenize(input: string): string[] {
	const tokens: string[] = [];
	let current = '';
	let inSingle = false;
	let inDouble = false;

	for (let i = 0; i < input.length; i++) {
		const ch = input[i];
		if (ch === "'" && !inDouble) {
			inSingle = !inSingle;
		} else if (ch === '"' && !inSingle) {
			inDouble = !inDouble;
		} else if (ch === ' ' && !inSingle && !inDouble) {
			if (current) { tokens.push(current); current = ''; }
		} else {
			current += ch;
		}
	}
	if (current) tokens.push(current);
	return tokens;
}

// Split a command line on | (not inside quotes)
function splitPipe(input: string): string[] {
	const parts: string[] = [];
	let current = '';
	let inSingle = false, inDouble = false;
	for (const ch of input) {
		if (ch === "'" && !inDouble) inSingle = !inSingle;
		else if (ch === '"' && !inSingle) inDouble = !inDouble;
		else if (ch === '|' && !inSingle && !inDouble) {
			parts.push(current.trim());
			current = '';
			continue;
		}
		current += ch;
	}
	parts.push(current.trim());
	return parts;
}

// Split on ; (not inside quotes), keeping && groups together
function splitSequence(input: string): string[] {
	const parts: string[] = [];
	let current = '';
	let inSingle = false, inDouble = false;
	for (const ch of input) {
		if (ch === "'" && !inDouble) inSingle = !inSingle;
		else if (ch === '"' && !inSingle) inDouble = !inDouble;
		else if (ch === ';' && !inSingle && !inDouble) {
			const t = current.trim();
			if (t) parts.push(t);
			current = '';
			continue;
		}
		current += ch;
	}
	const t = current.trim();
	if (t) parts.push(t);
	return parts;
}

// Parse > and >> redirection from the end of a command string
function parseRedirection(input: string): {
	command: string;
	redirect?: { append: boolean; path: string };
} {
	// Match >> before > (longer first)
	const appendMatch = input.match(/^(.*?)\s*>>\s*(\S+)\s*$/);
	if (appendMatch) return { command: appendMatch[1].trim(), redirect: { append: true, path: appendMatch[2] } };
	const writeMatch = input.match(/^(.*?)\s*>\s*(\S+)\s*$/);
	if (writeMatch) return { command: writeMatch[1].trim(), redirect: { append: false, path: writeMatch[2] } };
	return { command: input };
}

// ── Tab completion ────────────────────────────────────────────────────────────

export interface TabResult {
	completions: string[];
	prefix: string;
}

export function tabComplete(input: string, cursorPos: number, ctx: CommandContext): TabResult {
	const partial = input.slice(0, cursorPos);
	const tokens = tokenize(partial);

	// Command completion (first token or empty)
	if (tokens.length === 0 || (tokens.length === 1 && !partial.endsWith(' '))) {
		const prefix = tokens[0] ?? '';
		const completions = Object.keys(COMMANDS).filter((c) => c.startsWith(prefix)).sort();
		return { completions, prefix };
	}

	// Path completion (last token)
	const lastToken = partial.endsWith(' ') ? '' : tokens[tokens.length - 1];
	const dir = lastToken.includes('/')
		? lastToken.slice(0, lastToken.lastIndexOf('/') + 1)
		: '';
	const filePrefix = lastToken.includes('/')
		? lastToken.slice(lastToken.lastIndexOf('/') + 1)
		: lastToken;
	const absDir = dir ? resolvePath(ctx.cwd, dir) : ctx.cwd;

	try {
		const entries = ctx.fs.readdir(absDir);
		const completions = entries
			.filter((e) => e.name.startsWith(filePrefix))
			.map((e) => dir + e.name + (e.node.type === 'dir' ? '/' : ''))
			.sort();
		return { completions, prefix: lastToken };
	} catch {
		return { completions: [], prefix: lastToken };
	}
}

// ── Did you mean? ─────────────────────────────────────────────────────────────

function levenshtein(a: string, b: string): number {
	const m = a.length, n = b.length;
	const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
		Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
	);
	for (let i = 1; i <= m; i++)
		for (let j = 1; j <= n; j++)
			dp[i][j] = a[i - 1] === b[j - 1]
				? dp[i - 1][j - 1]
				: 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
	return dp[m][n];
}

function suggest(cmd: string): string | null {
	const known = Object.keys(COMMANDS);
	let best: string | null = null;
	let bestDist = Infinity;
	for (const k of known) {
		const d = levenshtein(cmd, k);
		if (d < bestDist && d <= 2) { bestDist = d; best = k; }
	}
	return best;
}

// ── Single command execution ──────────────────────────────────────────────────

function runOne(segment: string, ctx: CommandContext, stdin?: string): CommandResult {
	const { command, redirect } = parseRedirection(segment);
	if (!command) return { output: [], exitCode: 0 };

	const tokens = tokenize(command);
	if (!tokens.length) return { output: [], exitCode: 0 };
	const [cmd, ...args] = tokens;

	const expandedCtx: CommandContext = { ...ctx, stdin };

	const handler = COMMANDS[cmd];
	if (!handler) {
		const hint = suggest(cmd);
		const out: OutputLine[] = [
			{ text: `${cmd}: command not found`, class: 'error' }
		];
		if (hint) out.push({ text: `Did you mean: ${hint}?`, class: 'tip' });
		return { output: out, exitCode: 127 };
	}

	let result: CommandResult;
	try {
		result = handler(args, expandedCtx);
	} catch (e) {
		return {
			output: [{ text: `${cmd}: ${(e as Error).message}`, class: 'error' }],
			exitCode: 1
		};
	}

	if (redirect) {
		const absPath = resolvePath(ctx.cwd, redirect.path);
		const text = result.output.map((l) => l.text).join('\n') + '\n';
		try {
			if (redirect.append) ctx.fs.appendFile(absPath, text, ctx.permCtx);
			else ctx.fs.writeFile(absPath, text, ctx.permCtx);
		} catch (e) {
			return { output: [{ text: `${redirect.path}: ${(e as Error).message}`, class: 'error' }], exitCode: 1 };
		}
		return { output: [], exitCode: 0 };
	}

	return result;
}

// ── Pipeline execution ────────────────────────────────────────────────────────

function runPipeline(pipelineStr: string, ctx: CommandContext): CommandResult {
	const stages = splitPipe(pipelineStr);
	if (stages.length === 1) return runOne(stages[0], ctx);

	let stdin: string | undefined;
	let lastResult: CommandResult = { output: [], exitCode: 0 };

	for (let i = 0; i < stages.length; i++) {
		const tokens = tokenize(stages[i]);
		const cmd = tokens[0] ?? '';
		const isLast = i === stages.length - 1;

		if (!isLast && !PIPE_WHITELIST.has(cmd)) {
			// Non-whitelisted command in a pipe — run it but pass stdout forward
		}

		lastResult = runOne(stages[i], ctx, stdin);
		stdin = lastResult.output.map((l) => l.text).join('\n');
	}

	return lastResult;
}

// ── Public execute ────────────────────────────────────────────────────────────

export function execute(input: string, ctx: CommandContext): CommandResult {
	const trimmed = input.trim();
	if (!trimmed || trimmed.startsWith('#')) return { output: [], exitCode: 0 };

	// Sequence: split on ;
	const segments = splitSequence(trimmed);
	if (segments.length > 1) {
		const out: OutputLine[] = [];
		let exitCode = 0;
		for (const seg of segments) {
			const r = execute(seg, ctx);
			out.push(...r.output);
			exitCode = r.exitCode;
		}
		return { output: out, exitCode };
	}

	// && chains
	if (trimmed.includes('&&')) {
		const parts = trimmed.split('&&');
		const out: OutputLine[] = [];
		let exitCode = 0;
		for (const part of parts) {
			const r = runPipeline(part.trim(), ctx);
			out.push(...r.output);
			exitCode = r.exitCode;
			if (exitCode !== 0) break;
		}
		return { output: out, exitCode };
	}

	return runPipeline(trimmed, ctx);
}

export { COMMANDS };
