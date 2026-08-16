import { getApp } from './app-registry.js';

export interface WindowState {
	id: string;
	appId: string;
	title: string;
	x: number;
	y: number;
	width: number;
	height: number;
	minimized: boolean;
	maximized: boolean;
	/** Geometry before maximize */
	restoreX: number;
	restoreY: number;
	restoreWidth: number;
	restoreHeight: number;
	zIndex: number;
	initialProps?: Record<string, unknown>;
}

const LAYOUT_KEY = 'linux-sim-wm-layout';

class WindowManager {
	windows = $state<WindowState[]>([]);
	focusedId = $state<string | null>(null);
	private nextZ = 100;
	private idCounter = 0;

	open(appId: string, opts?: { title?: string; x?: number; y?: number; file?: string }): string | null {
		const app = getApp(appId);
		if (!app) return null;

		if (app.singleton) {
			const existing = this.windows.find((w) => w.appId === appId);
			if (existing) {
				existing.minimized = false;
				this.focus(existing.id);
				return existing.id;
			}
		}

		const id = `w${++this.idCounter}`;
		const offset = ((this.idCounter - 1) % 8) * 28;
		const x = opts?.x ?? 60 + offset;
		const y = opts?.y ?? 30 + offset;
		const win: WindowState = {
			id,
			appId,
			title: opts?.title ?? app.title,
			x,
			y,
			width: app.defaultWidth,
			height: app.defaultHeight,
			minimized: false,
			maximized: false,
			restoreX: x,
			restoreY: y,
			restoreWidth: app.defaultWidth,
			restoreHeight: app.defaultHeight,
			zIndex: ++this.nextZ,
			initialProps: opts?.file ? { file: opts.file } : undefined
		};
		this.windows.push(win);
		this.focusedId = id;
		return id;
	}

	close(id: string): void {
		const idx = this.windows.findIndex((w) => w.id === id);
		if (idx < 0) return;
		this.windows.splice(idx, 1);
		if (this.focusedId === id) {
			const top = [...this.windows].sort((a, b) => b.zIndex - a.zIndex)[0];
			this.focusedId = top?.id ?? null;
		}
		this.saveLayout();
	}

	focus(id: string): void {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		win.zIndex = ++this.nextZ;
		this.focusedId = id;
	}

	minimize(id: string): void {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		win.minimized = true;
		if (this.focusedId === id) {
			const visible = this.windows.filter((w) => !w.minimized && w.id !== id);
			const top = visible.sort((a, b) => b.zIndex - a.zIndex)[0];
			this.focusedId = top?.id ?? null;
		}
		this.saveLayout();
	}

	restore(id: string): void {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		win.minimized = false;
		this.focus(id);
		this.saveLayout();
	}

	toggleMaximize(id: string): void {
		const win = this.windows.find((w) => w.id === id);
		if (!win) return;
		if (win.maximized) {
			win.x = win.restoreX;
			win.y = win.restoreY;
			win.width = win.restoreWidth;
			win.height = win.restoreHeight;
			win.maximized = false;
		} else {
			win.restoreX = win.x;
			win.restoreY = win.y;
			win.restoreWidth = win.width;
			win.restoreHeight = win.height;
			const surface = document.querySelector<HTMLElement>('.desktop-surface');
			win.x = 0;
			win.y = 0;
			win.width = surface?.clientWidth ?? window.innerWidth;
			win.height = surface?.clientHeight ?? window.innerHeight - 28;
			win.maximized = true;
		}
		this.saveLayout();
	}

	move(id: string, x: number, y: number): void {
		const win = this.windows.find((w) => w.id === id);
		if (!win || win.maximized) return;
		win.x = x;
		win.y = Math.max(0, y);
	}

	resize(id: string, x: number, y: number, width: number, height: number): void {
		const win = this.windows.find((w) => w.id === id);
		if (!win || win.maximized) return;
		const app = getApp(win.appId);
		const minW = app?.minWidth ?? 200;
		const minH = app?.minHeight ?? 150;
		win.x = x;
		win.y = Math.max(0, y);
		win.width = Math.max(width, minW);
		win.height = Math.max(height, minH);
	}

	saveLayout(): void {
		try {
			localStorage.setItem(LAYOUT_KEY, JSON.stringify(this.windows));
		} catch {
			/* storage unavailable */
		}
	}

	loadLayout(knownAppIds: string[]): void {
		try {
			const raw = localStorage.getItem(LAYOUT_KEY);
			if (!raw) return;
			const saved = JSON.parse(raw) as WindowState[];
			for (const s of saved) {
				if (!knownAppIds.includes(s.appId) || !getApp(s.appId)) continue;
				const id = `w${++this.idCounter}`;
				this.nextZ = Math.max(this.nextZ, s.zIndex);
				this.windows.push({ ...s, id });
			}
			const top = [...this.windows].sort((a, b) => b.zIndex - a.zIndex)[0];
			this.focusedId = top?.id ?? null;
		} catch {
			/* ignore corrupt layout */
		}
	}
}

export const wm = new WindowManager();
