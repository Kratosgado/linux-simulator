import { VfsError } from '../../../vfs/types.js';
import { resolvePath } from '../../../vfs/path-utils.js';
import type { CommandHandler, OutputLine } from '../types.js';

function readLines(content: string): string[] {
	return content.split('\n');
}

export const cat: CommandHandler = (args, ctx) => {
	const stdin = ctx.stdin;
	if (args.length === 0 && stdin !== undefined) {
		return { output: readLines(stdin).map((t) => ({ text: t })), exitCode: 0 };
	}
	if (!args.length) return { output: [{ text: 'cat: missing operand', class: 'error' }], exitCode: 1 };
	const out: OutputLine[] = [];
	for (const p of args) {
		const abs = resolvePath(ctx.cwd, p);
		try {
			const node = ctx.fs.stat(abs);
			if (node.type === 'dir') {
				out.push({ text: `cat: ${p}: Is a directory`, class: 'error' });
				continue;
			}
			const content = ctx.fs.readFile(abs, ctx.permCtx);
			out.push(...readLines(content).map((t) => ({ text: t })));
		} catch (e) {
			out.push({ text: `cat: ${p}: ${e instanceof VfsError && e.code === 'ENOENT' ? 'No such file or directory' : (e as Error).message}`, class: 'error' });
		}
	}
	return { output: out, exitCode: out.some((l) => l.class === 'error') ? 1 : 0 };
};

export const head: CommandHandler = (args, ctx) => {
	let n = 10;
	const paths: string[] = [];
	for (let i = 0; i < args.length; i++) {
		if ((args[i] === '-n' || args[i] === '-') && args[i + 1]) n = parseInt(args[++i], 10);
		else if (args[i].match(/^-\d+$/)) n = parseInt(args[i].slice(1), 10);
		else paths.push(args[i]);
	}
	const source = paths[0]
		? ctx.fs.readFile(resolvePath(ctx.cwd, paths[0]), ctx.permCtx)
		: ctx.stdin ?? '';
	const lines = readLines(source).slice(0, n);
	return { output: lines.map((t) => ({ text: t })), exitCode: 0 };
};

export const tail: CommandHandler = (args, ctx) => {
	let n = 10;
	const paths: string[] = [];
	for (let i = 0; i < args.length; i++) {
		if ((args[i] === '-n') && args[i + 1]) n = parseInt(args[++i], 10);
		else if (args[i].match(/^-\d+$/)) n = parseInt(args[i].slice(1), 10);
		else paths.push(args[i]);
	}
	const source = paths[0]
		? ctx.fs.readFile(resolvePath(ctx.cwd, paths[0]), ctx.permCtx)
		: ctx.stdin ?? '';
	const lines = readLines(source);
	return { output: lines.slice(Math.max(0, lines.length - n)).map((t) => ({ text: t })), exitCode: 0 };
};

export const echo: CommandHandler = (args, _ctx) => {
	const text = args.join(' ');
	return { output: [{ text }], exitCode: 0 };
};

export const grep: CommandHandler = (args, ctx) => {
	const flags = new Set<string>();
	const rest: string[] = [];
	for (const a of args) {
		if (a.startsWith('-')) for (const c of a.slice(1)) flags.add(c);
		else rest.push(a);
	}
	if (!rest.length) return { output: [{ text: 'grep: missing pattern', class: 'error' }], exitCode: 1 };
	const [pattern, ...filePaths] = rest;
	const ignoreCase = flags.has('i');
	const recursive = flags.has('r');

	let re: RegExp;
	try {
		re = new RegExp(pattern, ignoreCase ? 'i' : '');
	} catch {
		return { output: [{ text: `grep: invalid pattern: ${pattern}`, class: 'error' }], exitCode: 1 };
	}

	const out: OutputLine[] = [];
	const multiFile = filePaths.length > 1 || recursive;

	function grepContent(content: string, label: string) {
		for (const line of content.split('\n')) {
			if (re.test(line)) {
				out.push({ text: multiFile ? `${label}:${line}` : line });
			}
		}
	}

	function grepPath(p: string) {
		const abs = resolvePath(ctx.cwd, p);
		try {
			const node = ctx.fs.stat(abs);
			if (node.type === 'dir' && recursive) {
				const entries = ctx.fs.readdir(abs);
				for (const { name } of entries) grepPath(`${abs}/${name}`);
			} else if (node.type === 'file') {
				grepContent(ctx.fs.readFile(abs, ctx.permCtx), abs);
			}
		} catch {
			out.push({ text: `grep: ${p}: No such file or directory`, class: 'error' });
		}
	}

	if (filePaths.length === 0 && ctx.stdin !== undefined) {
		grepContent(ctx.stdin, '(stdin)');
	} else {
		for (const p of filePaths) grepPath(p);
	}

	return { output: out, exitCode: out.some((l) => l.class !== 'error') ? 0 : 1 };
};

export const wc: CommandHandler = (args, ctx) => {
	const flags = new Set<string>();
	const paths: string[] = [];
	for (const a of args) {
		if (a.startsWith('-')) for (const c of a.slice(1)) flags.add(c);
		else paths.push(a);
	}
	const showLines = flags.has('l') || flags.size === 0;
	const showWords = flags.has('w') || flags.size === 0;
	const showChars = flags.has('c') || flags.size === 0;

	const source = paths[0]
		? ctx.fs.readFile(resolvePath(ctx.cwd, paths[0]), ctx.permCtx)
		: ctx.stdin ?? '';
	const lines = source.split('\n').length - (source.endsWith('\n') ? 1 : 0);
	const words = source.trim() ? source.trim().split(/\s+/).length : 0;
	const chars = source.length;
	const parts = [
		...(showLines ? [String(lines).padStart(4)] : []),
		...(showWords ? [String(words).padStart(4)] : []),
		...(showChars ? [String(chars).padStart(4)] : []),
		...(paths[0] ? [paths[0]] : [])
	];
	return { output: [{ text: parts.join(' ') }], exitCode: 0 };
};

export const sort: CommandHandler = (args, ctx) => {
	const flags = new Set<string>();
	const paths: string[] = [];
	for (const a of args) {
		if (a.startsWith('-')) for (const c of a.slice(1)) flags.add(c);
		else paths.push(a);
	}
	const source = paths[0]
		? ctx.fs.readFile(resolvePath(ctx.cwd, paths[0]), ctx.permCtx)
		: ctx.stdin ?? '';
	const lines = source.split('\n').filter((l) => l !== '' || paths.length === 0);
	const reversed = flags.has('r');
	const sorted = [...lines].sort((a, b) => (reversed ? b.localeCompare(a) : a.localeCompare(b)));
	return { output: sorted.map((t) => ({ text: t })), exitCode: 0 };
};

export const uniq: CommandHandler = (args, ctx) => {
	const source = args[0]
		? ctx.fs.readFile(resolvePath(ctx.cwd, args[0]), ctx.permCtx)
		: ctx.stdin ?? '';
	const lines = source.split('\n');
	const result: string[] = [];
	for (let i = 0; i < lines.length; i++) {
		if (i === 0 || lines[i] !== lines[i - 1]) result.push(lines[i]);
	}
	return { output: result.map((t) => ({ text: t })), exitCode: 0 };
};
