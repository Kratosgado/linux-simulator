import type { VirtualFileSystem } from '../vfs/filesystem.js';
import type { PermissionContext } from '../vfs/types.js';

export interface AppContext {
	fs: VirtualFileSystem;
	user: string;
	group: string;
	permCtx: PermissionContext;
}

export interface AppDefinition {
	id: string;
	title: string;
	/** Inline SVG string for the app icon */
	icon: string;
	defaultWidth: number;
	defaultHeight: number;
	minWidth: number;
	minHeight: number;
	/** Only one instance allowed at a time */
	singleton: boolean;
	/** Mount the app into a DOM container. Returns a cleanup function. */
	mount(container: HTMLElement, ctx: AppContext, props?: Record<string, unknown>): () => void;
}

const registry = new Map<string, AppDefinition>();

export function registerApp(def: AppDefinition): void {
	registry.set(def.id, def);
}

export function getApp(id: string): AppDefinition | undefined {
	return registry.get(id);
}

export function getAllApps(): AppDefinition[] {
	return [...registry.values()];
}

export const PINNED_APP_IDS = ['terminal', 'file-manager', 'text-editor', 'lessons', 'settings'];

export function getPinnedApps(): AppDefinition[] {
	return PINNED_APP_IDS.map((id) => registry.get(id)).filter(
		(app): app is AppDefinition => app !== undefined
	);
}
