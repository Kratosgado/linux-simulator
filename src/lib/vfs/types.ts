export interface FsNodeBase {
	name: string;
	owner: string;
	group: string;
	/** Unix permission bits, e.g. 0o755 */
	mode: number;
	createdAt: number;
	modifiedAt: number;
}

export interface FileNode extends FsNodeBase {
	type: 'file';
	content: string;
}

export interface DirNode extends FsNodeBase {
	type: 'dir';
	children: Record<string, FsNode>;
}

export type FsNode = FileNode | DirNode;

export interface FsSnapshot {
	version: number;
	root: DirNode;
}

export interface PermissionContext {
	user: string;
	group: string;
	isSudo: boolean;
}

export class VfsError extends Error {
	constructor(
		public readonly code: 'ENOENT' | 'EACCES' | 'EEXIST' | 'ENOTDIR' | 'EISDIR' | 'ENOTEMPTY',
		message: string
	) {
		super(message);
		this.name = 'VfsError';
	}
}
