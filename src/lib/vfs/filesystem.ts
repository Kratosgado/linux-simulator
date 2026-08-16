import type { DirNode, FileNode, FsNode, FsSnapshot, PermissionContext } from './types.js';
import { VfsError } from './types.js';
import { normalizePath, dirname, basename, splitPath, joinPath } from './path-utils.js';
import { assertPermission } from './permissions.js';
import { createSeedFilesystem } from './seed.js';
import { debounce } from '../utils/debounce.js';

export type VfsEventKind = 'create' | 'modify' | 'delete' | 'rename';

export interface VfsChangeEvent {
	kind: VfsEventKind;
	path: string;
	newPath?: string;
}

type VfsListener = (event: VfsChangeEvent) => void;

export class VirtualFileSystem {
	private root: DirNode;
	private persistFn: (() => void) | null = null;
	private listeners = new Set<VfsListener>();

	constructor(snapshot?: FsSnapshot) {
		this.root = snapshot?.root ?? createSeedFilesystem();
	}

	setPersist(fn: (snapshot: FsSnapshot) => Promise<void>, debounceMs = 300): void {
		this.persistFn = debounce(() => fn({ version: 1, root: this.root }), debounceMs);
	}

	private flush(): void {
		this.persistFn?.();
	}

	private emit(event: VfsChangeEvent): void {
		for (const l of this.listeners) {
			try {
				l(event);
			} catch {
				/* ignore listener errors */
			}
		}
		this.flush();
	}

	/** Subscribe to all VFS mutations. Returns an unsubscribe function. */
	on(listener: VfsListener): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	getSnapshot(): FsSnapshot {
		return { version: 1, root: structuredClone(this.root) };
	}

	reset(): void {
		this.root = createSeedFilesystem();
		this.flush();
		this.emit({ kind: 'create', path: '/' });
	}

	importSnapshot(snapshot: FsSnapshot): void {
		if (!snapshot?.root || typeof snapshot.version !== 'number') {
			throw new Error('Invalid filesystem snapshot');
		}
		this.root = structuredClone(snapshot.root);
		this.flush();
		this.emit({ kind: 'create', path: '/' });
	}

	// ── Internal traversal ──────────────────────────────────────────────────

	private traverseToParent(absPath: string): { parent: DirNode; name: string } {
		if (absPath === '/') throw new VfsError('ENOENT', 'Cannot modify root');
		const parts = splitPath(absPath);
		let node: FsNode = this.root;
		for (let i = 0; i < parts.length - 1; i++) {
			if (node.type !== 'dir')
				throw new VfsError('ENOTDIR', `Not a directory: ${parts.slice(0, i + 1).join('/')}`);
			const child: FsNode | undefined = (node as DirNode).children[parts[i]];
			if (!child)
				throw new VfsError(
					'ENOENT',
					`No such file or directory: /${parts.slice(0, i + 1).join('/')}`
				);
			node = child;
		}
		if (node.type !== 'dir') throw new VfsError('ENOTDIR', `Not a directory: ${dirname(absPath)}`);
		return { parent: node as DirNode, name: parts[parts.length - 1] };
	}

	private getNode(absPath: string): FsNode {
		if (absPath === '/') return this.root;
		const { parent, name } = this.traverseToParent(absPath);
		const node = parent.children[name];
		if (!node) throw new VfsError('ENOENT', `No such file or directory: ${absPath}`);
		return node;
	}

	// ── Public API ───────────────────────────────────────────────────────────

	exists(path: string): boolean {
		try {
			this.getNode(normalizePath(path));
			return true;
		} catch {
			return false;
		}
	}

	stat(path: string, ctx?: PermissionContext): FsNode {
		return this.getNode(normalizePath(path));
	}

	readdir(path: string, ctx?: PermissionContext): Array<{ name: string; node: FsNode }> {
		const abs = normalizePath(path);
		const node = this.getNode(abs);
		if (node.type !== 'dir') throw new VfsError('ENOTDIR', `Not a directory: ${path}`);
		if (ctx) assertPermission(node, 'read', ctx, path);
		return Object.entries((node as DirNode).children).map(([name, n]) => ({ name, node: n }));
	}

	readFile(path: string, ctx?: PermissionContext): string {
		const abs = normalizePath(path);
		const node = this.getNode(abs);
		if (node.type !== 'file') throw new VfsError('EISDIR', `Is a directory: ${path}`);
		if (ctx) assertPermission(node, 'read', ctx, path);
		return (node as FileNode).content;
	}

	writeFile(path: string, content: string, ctx?: PermissionContext): void {
		const abs = normalizePath(path);
		let existing: FsNode | null = null;
		try {
			existing = this.getNode(abs);
		} catch {
			/* new file */
		}

		if (existing) {
			if (existing.type !== 'file') throw new VfsError('EISDIR', `Is a directory: ${path}`);
			if (ctx) assertPermission(existing, 'write', ctx, path);
			(existing as FileNode).content = content;
			existing.modifiedAt = Date.now();
			this.emit({ kind: 'modify', path: abs });
		} else {
			const { parent, name } = this.traverseToParent(abs);
			if (ctx) assertPermission(parent, 'write', ctx, dirname(abs));
			const now = Date.now();
			parent.children[name] = {
				type: 'file',
				name,
				content,
				owner: ctx?.user ?? 'student',
				group: ctx?.group ?? 'students',
				mode: 0o644,
				createdAt: now,
				modifiedAt: now
			} satisfies FileNode;
			parent.modifiedAt = now;
			this.emit({ kind: 'create', path: abs });
		}
	}

	appendFile(path: string, content: string, ctx?: PermissionContext): void {
		let existing = '';
		try {
			existing = this.readFile(path, ctx);
		} catch (e) {
			if (e instanceof VfsError && e.code !== 'ENOENT') throw e;
		}
		this.writeFile(path, existing + content, ctx);
	}

	touch(path: string, ctx?: PermissionContext): void {
		const abs = normalizePath(path);
		let existing: FsNode | null = null;
		try {
			existing = this.getNode(abs);
		} catch {
			/* will create */
		}
		if (existing) {
			existing.modifiedAt = Date.now();
			this.emit({ kind: 'modify', path: abs });
		} else {
			this.writeFile(abs, '', ctx);
		}
	}

	mkdir(path: string, ctx?: PermissionContext, opts: { recursive?: boolean } = {}): void {
		const abs = normalizePath(path);
		if (opts.recursive) {
			const parts = splitPath(abs);
			let current = '/';
			for (const part of parts) {
				current = joinPath(current, part);
				if (!this.exists(current)) this._mkdir(current, ctx);
			}
			return;
		}
		if (this.exists(abs)) throw new VfsError('EEXIST', `File exists: ${path}`);
		this._mkdir(abs, ctx);
	}

	private _mkdir(abs: string, ctx?: PermissionContext): void {
		const { parent, name } = this.traverseToParent(abs);
		if (ctx) assertPermission(parent, 'write', ctx, dirname(abs));
		const now = Date.now();
		parent.children[name] = {
			type: 'dir',
			name,
			children: {},
			owner: ctx?.user ?? 'student',
			group: ctx?.group ?? 'students',
			mode: 0o755,
			createdAt: now,
			modifiedAt: now
		} satisfies DirNode;
		parent.modifiedAt = now;
		this.emit({ kind: 'create', path: abs });
	}

	rmdir(path: string, ctx?: PermissionContext): void {
		const abs = normalizePath(path);
		const node = this.getNode(abs);
		if (node.type !== 'dir') throw new VfsError('ENOTDIR', `Not a directory: ${path}`);
		if (Object.keys((node as DirNode).children).length > 0)
			throw new VfsError('ENOTEMPTY', `Directory not empty: ${path}`);
		const { parent, name } = this.traverseToParent(abs);
		if (ctx) assertPermission(parent, 'write', ctx, dirname(abs));
		delete parent.children[name];
		parent.modifiedAt = Date.now();
		this.emit({ kind: 'delete', path: abs });
	}

	rm(path: string, ctx?: PermissionContext, opts: { recursive?: boolean; force?: boolean } = {}): void {
		const abs = normalizePath(path);
		let node: FsNode;
		try {
			node = this.getNode(abs);
		} catch (e) {
			if (opts.force && e instanceof VfsError && e.code === 'ENOENT') return;
			throw e;
		}
		if (node.type === 'dir' && !opts.recursive)
			throw new VfsError('EISDIR', `Is a directory: ${path} — use -r to remove directories`);
		const { parent, name } = this.traverseToParent(abs);
		if (ctx) assertPermission(parent, 'write', ctx, dirname(abs));
		delete parent.children[name];
		parent.modifiedAt = Date.now();
		this.emit({ kind: 'delete', path: abs });
	}

	mv(srcPath: string, destPath: string, ctx?: PermissionContext): void {
		const absSrc = normalizePath(srcPath);
		const absDest0 = normalizePath(destPath);
		const srcNode = this.getNode(absSrc);

		let absDest = absDest0;
		try {
			const destNode = this.getNode(absDest0);
			if (destNode.type === 'dir') absDest = joinPath(absDest0, basename(absSrc));
		} catch {
			/* dest doesn't exist, use as-is */
		}

		const { parent: destParent, name: destName } = this.traverseToParent(absDest);
		if (ctx) assertPermission(destParent, 'write', ctx, dirname(absDest));
		const { parent: srcParent, name: srcName } = this.traverseToParent(absSrc);
		if (ctx) assertPermission(srcParent, 'write', ctx, dirname(absSrc));

		const cloned = structuredClone(srcNode);
		cloned.name = destName;
		cloned.modifiedAt = Date.now();
		destParent.children[destName] = cloned;
		destParent.modifiedAt = Date.now();
		delete srcParent.children[srcName];
		srcParent.modifiedAt = Date.now();
		this.emit({ kind: 'rename', path: absSrc, newPath: absDest });
	}

	cp(
		srcPath: string,
		destPath: string,
		ctx?: PermissionContext,
		opts: { recursive?: boolean } = {}
	): void {
		const absSrc = normalizePath(srcPath);
		const absDest0 = normalizePath(destPath);
		const srcNode = this.getNode(absSrc);
		if (srcNode.type === 'dir' && !opts.recursive)
			throw new VfsError('EISDIR', `Omitting directory '${srcPath}' — use -r to copy directories`);

		let absDest = absDest0;
		try {
			const destNode = this.getNode(absDest0);
			if (destNode.type === 'dir') absDest = joinPath(absDest0, basename(absSrc));
		} catch {
			/* dest doesn't exist */
		}

		this._cpRecursive(srcNode, absDest, ctx);
	}

	private _cpRecursive(srcNode: FsNode, destPath: string, ctx?: PermissionContext): void {
		const { parent, name } = this.traverseToParent(destPath);
		if (ctx) assertPermission(parent, 'write', ctx, dirname(destPath));
		const now = Date.now();
		const cloned = structuredClone(srcNode);
		cloned.name = name;
		cloned.createdAt = now;
		cloned.modifiedAt = now;
		if (ctx) {
			cloned.owner = ctx.user;
			cloned.group = ctx.group;
		}
		parent.children[name] = cloned;
		parent.modifiedAt = now;
		this.emit({ kind: 'create', path: destPath });
	}

	chmod(path: string, mode: number, ctx?: PermissionContext): void {
		const abs = normalizePath(path);
		const node = this.getNode(abs);
		if (ctx && !ctx.isSudo && ctx.user !== 'root' && node.owner !== ctx.user)
			throw new VfsError('EACCES', `Operation not permitted: ${path}`);
		node.mode = mode;
		node.modifiedAt = Date.now();
		this.emit({ kind: 'modify', path: abs });
	}

	chown(path: string, owner: string, group: string, ctx?: PermissionContext): void {
		const abs = normalizePath(path);
		const node = this.getNode(abs);
		if (ctx && !ctx.isSudo && ctx.user !== 'root')
			throw new VfsError('EACCES', `Operation not permitted: ${path}`);
		node.owner = owner;
		node.group = group;
		node.modifiedAt = Date.now();
		this.emit({ kind: 'modify', path: abs });
	}
}
