import { VfsError, type FsNode, type PermissionContext } from './types.js';

export type Permission = 'read' | 'write' | 'execute';

export function checkPermission(
	node: FsNode,
	permission: Permission,
	ctx: PermissionContext
): boolean {
	if (ctx.user === 'root' || ctx.isSudo) return true;

	const isOwner = node.owner === ctx.user;
	const isGroup = node.group === ctx.group;

	const bits = isOwner
		? { r: 0o400, w: 0o200, x: 0o100 }
		: isGroup
			? { r: 0o040, w: 0o020, x: 0o010 }
			: { r: 0o004, w: 0o002, x: 0o001 };

	return permission === 'read'
		? (node.mode & bits.r) !== 0
		: permission === 'write'
			? (node.mode & bits.w) !== 0
			: (node.mode & bits.x) !== 0;
}

export function assertPermission(
	node: FsNode,
	permission: Permission,
	ctx: PermissionContext,
	path: string
): void {
	if (!checkPermission(node, permission, ctx)) {
		throw new VfsError('EACCES', `Permission denied: ${path}`);
	}
}

export function formatMode(type: 'file' | 'dir', mode: number): string {
	const prefix = type === 'dir' ? 'd' : '-';
	const chars = 'rwxrwxrwx';
	const bits = [0o400, 0o200, 0o100, 0o040, 0o020, 0o010, 0o004, 0o002, 0o001];
	const perms = bits.map((bit, i) => (mode & bit ? chars[i] : '-')).join('');
	return prefix + perms;
}

export function parseSymbolicMode(current: number, spec: string): number {
	if (/^\d+$/.test(spec)) {
		const parsed = parseInt(spec, 8);
		if (isNaN(parsed) || parsed < 0 || parsed > 0o777)
			throw new Error(`Invalid mode: ${spec}`);
		return parsed;
	}

	let mode = current;
	for (const part of spec.split(',')) {
		const match = part.match(/^([ugoa]*)([+\-=])([rwx]+)$/);
		if (!match) throw new Error(`Invalid mode spec: ${part}`);
		const [, who, op, perms] = match;

		const shifts =
			who === '' || who.includes('a')
				? [6, 3, 0]
				: [
						...(who.includes('u') ? [6] : []),
						...(who.includes('g') ? [3] : []),
						...(who.includes('o') ? [0] : [])
					];

		for (const shift of shifts) {
			for (const p of perms) {
				const bit = (p === 'r' ? 4 : p === 'w' ? 2 : 1) << shift;
				if (op === '+') mode |= bit;
				else if (op === '-') mode &= ~bit;
				else {
					mode &= ~(7 << shift);
					mode |= bit;
				}
			}
		}
	}
	return mode;
}
