import { VirtualFileSystem } from '../vfs/filesystem.js';
import { loadSnapshot, saveSnapshot } from '../vfs/indexeddb-store.js';
import type { PermissionContext } from '../vfs/types.js';

export class SimContext {
	fs = new VirtualFileSystem();
	user = 'student';
	group = 'students';
	initialized = $state(false);

	get permCtx(): PermissionContext {
		return { user: this.user, group: this.group, isSudo: false };
	}

	async init(): Promise<void> {
		const snapshot = await loadSnapshot();
		this.fs = new VirtualFileSystem(snapshot ?? undefined);
		this.fs.setPersist((snap) => saveSnapshot(snap), 300);
		this.initialized = true;
	}

	async reset(): Promise<void> {
		this.fs.reset();
	}
}

export const simCtx = new SimContext();
