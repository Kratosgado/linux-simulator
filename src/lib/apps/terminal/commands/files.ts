import { VfsError } from '../../../vfs/types.js';
import { resolvePath, basename, dirname } from '../../../vfs/path-utils.js';
import type { CommandHandler } from '../types.js';

const DESTRUCTIVE_PATHS = ['/', '/etc', '/usr', '/bin', '/var', '/proc', '/dev'];

function isDangerous(path: string): boolean {
	return DESTRUCTIVE_PATHS.includes(path) || path === '/home' || path === '/home/student';
}

export const mkdir: CommandHandler = (args, ctx) => {
	const flags = new Set<string>();
	const paths: string[] = [];
	for (const a of args) {
		if (a.startsWith('-')) for (const c of a.slice(1)) flags.add(c);
		else paths.push(a);
	}
	if (!paths.length) return { output: [{ text: 'mkdir: missing operand', class: 'error' }], exitCode: 1 };
	const recursive = flags.has('p');
	const out = [];
	for (const p of paths) {
		const abs = resolvePath(ctx.cwd, p);
		try {
			ctx.fs.mkdir(abs, ctx.permCtx, { recursive });
		} catch (e) {
			const msg = e instanceof VfsError ? e.message : String(e);
			out.push({ text: `mkdir: ${msg}`, class: 'error' as const });
		}
	}
	return { output: out, exitCode: out.length ? 1 : 0 };
};

export const touch: CommandHandler = (args, ctx) => {
	if (!args.length) return { output: [{ text: 'touch: missing operand', class: 'error' }], exitCode: 1 };
	const out = [];
	for (const p of args) {
		try {
			ctx.fs.touch(resolvePath(ctx.cwd, p), ctx.permCtx);
		} catch (e) {
			out.push({ text: `touch: ${e instanceof VfsError ? e.message : String(e)}`, class: 'error' as const });
		}
	}
	return { output: out, exitCode: out.length ? 1 : 0 };
};

export const rm: CommandHandler = (args, ctx) => {
	const flags = new Set<string>();
	const paths: string[] = [];
	for (const a of args) {
		if (a.startsWith('-')) for (const c of a.slice(1)) flags.add(c);
		else paths.push(a);
	}
	if (!paths.length) return { output: [{ text: 'rm: missing operand', class: 'error' }], exitCode: 1 };

	const recursive = flags.has('r') || flags.has('R');
	const force = flags.has('f');
	const out = [];

	for (const p of paths) {
		const abs = resolvePath(ctx.cwd, p);
		if (isDangerous(abs) && recursive) {
			out.push({
				text: `rm: refusing to remove '${abs}' — that would break the system.\nThis is a teaching moment: be very careful with rm -r on important directories!`,
				class: 'error' as const
			});
			out.push({ text: 'Tip: rm -rf / would destroy everything on a real Linux system.', class: 'tip' as const });
			continue;
		}
		try {
			ctx.fs.rm(abs, ctx.permCtx, { recursive, force });
		} catch (e) {
			if (!force) out.push({ text: `rm: ${e instanceof VfsError ? e.message : String(e)}`, class: 'error' as const });
		}
	}
	return { output: out, exitCode: out.filter((l) => l.class === 'error').length ? 1 : 0 };
};

export const rmdir: CommandHandler = (args, ctx) => {
	if (!args.length) return { output: [{ text: 'rmdir: missing operand', class: 'error' }], exitCode: 1 };
	const out = [];
	for (const p of args) {
		try {
			ctx.fs.rmdir(resolvePath(ctx.cwd, p), ctx.permCtx);
		} catch (e) {
			out.push({ text: `rmdir: ${e instanceof VfsError ? e.message : String(e)}`, class: 'error' as const });
		}
	}
	return { output: out, exitCode: out.length ? 1 : 0 };
};

export const cp: CommandHandler = (args, ctx) => {
	const flags = new Set<string>();
	const paths: string[] = [];
	for (const a of args) {
		if (a.startsWith('-')) for (const c of a.slice(1)) flags.add(c);
		else paths.push(a);
	}
	if (paths.length < 2)
		return { output: [{ text: 'cp: missing destination operand', class: 'error' }], exitCode: 1 };
	const recursive = flags.has('r') || flags.has('R');
	const [src, dest] = [resolvePath(ctx.cwd, paths[0]), resolvePath(ctx.cwd, paths[1])];
	try {
		ctx.fs.cp(src, dest, ctx.permCtx, { recursive });
		return { output: [], exitCode: 0 };
	} catch (e) {
		return { output: [{ text: `cp: ${e instanceof VfsError ? e.message : String(e)}`, class: 'error' }], exitCode: 1 };
	}
};

export const mv: CommandHandler = (args, ctx) => {
	if (args.length < 2)
		return { output: [{ text: 'mv: missing destination operand', class: 'error' }], exitCode: 1 };
	const [src, dest] = [resolvePath(ctx.cwd, args[0]), resolvePath(ctx.cwd, args[1])];
	try {
		ctx.fs.mv(src, dest, ctx.permCtx);
		return { output: [], exitCode: 0 };
	} catch (e) {
		return { output: [{ text: `mv: ${e instanceof VfsError ? e.message : String(e)}`, class: 'error' }], exitCode: 1 };
	}
};
