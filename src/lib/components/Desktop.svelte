<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { sessionStore } from '$lib/os/session.svelte.js';
	import { appSettings } from '$lib/os/settings.svelte.js';
	import type { AppContext } from '$lib/os/app-registry.js';
	import type { FsNode } from '$lib/vfs/types.js';
	import Window from './Window.svelte';
	import TopBar from './TopBar.svelte';
	import Dock from './Dock.svelte';
	import NameDialog from './NameDialog.svelte';
	let { ctx }: { ctx: AppContext } = $props();

	const DESKTOP_PATH = '/home/student/Desktop';

	interface ContextMenuState { x: number; y: number }
	let contextMenu = $state<ContextMenuState | null>(null);
	let modal = $state<{ type: 'file' | 'folder' } | null>(null);
	let desktopEntries = $state<Array<{ name: string; node: FsNode }>>([]);

	$effect(() => {
		loadDesktopEntries();
		const off = ctx.fs.on((event) => {
			if (event.path.startsWith(DESKTOP_PATH)) loadDesktopEntries();
		});
		return off;
	});

	function loadDesktopEntries() {
		try {
			desktopEntries = ctx.fs.readdir(DESKTOP_PATH, ctx.permCtx);
		} catch {
			desktopEntries = [];
		}
	}

	let activitiesOpen = $state(false);
	let altTabOpen = $state(false);
	let altTabIndex = $state(0);
	let tourStep = $state(0);

	const desktopIcons = [
		{ id: 'terminal', label: 'Terminal' },
		{ id: 'file-manager', label: 'Files' },
		{ id: 'text-editor', label: 'Text Editor' },
		{ id: 'lessons', label: 'Lessons' },
		{ id: 'settings', label: 'Settings' }
	];

	const tourSteps = [
		{
			title: 'Welcome to Linux Simulator!',
			desc: 'This is your desktop. Start by opening the Terminal — your gateway to the Linux command line.',
			target: 'Terminal'
		},
		{
			title: 'File Manager',
			desc: 'Browse your virtual filesystem with the File Manager. Open, create, and delete files just like a real Linux system.',
			target: 'Files'
		},
		{
			title: 'Lessons',
			desc: 'Work through guided Linux lessons to build your skills step by step. Track your progress in the top bar.',
			target: 'Lessons'
		},
		{
			title: 'Top Bar',
			desc: 'Use the top bar to manage sessions, check system status, and access quick settings. Click the grid icon for session options.',
			target: 'Top Bar'
		}
	];

	const visibleWindows = $derived(wm.windows.filter((w) => !w.minimized));

	function onContextMenu(e: MouseEvent) {
		if ((e.target as Element).closest('.window')) return;
		e.preventDefault();
		contextMenu = { x: e.clientX, y: e.clientY };
	}

	function closeMenu() { contextMenu = null; }

	function menuAction(fn: () => void) {
		fn();
		closeMenu();
	}

	function handleGlobalKey(e: KeyboardEvent) {
		const tag = (e.target as HTMLElement).tagName;
		const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

		if (e.key === 'Escape') {
			if (activitiesOpen) { activitiesOpen = false; return; }
			if (altTabOpen) { altTabOpen = false; return; }
		}

		if (e.altKey && e.key === 'F4') {
			if (wm.focusedId) { e.preventDefault(); wm.close(wm.focusedId); }
			return;
		}

		if (e.altKey && e.key === 'Tab') {
			e.preventDefault();
			if (!altTabOpen) {
				altTabOpen = true;
				altTabIndex = 0;
			} else {
				altTabIndex = (altTabIndex + 1) % Math.max(wm.windows.length, 1);
			}
			return;
		}

		if ((e.code === 'MetaLeft' || e.code === 'MetaRight') && !e.altKey && !e.ctrlKey && !e.shiftKey) {
			e.preventDefault();
			if (e.key === 'Meta') {
				activitiesOpen = !activitiesOpen;
				altTabOpen = false;
			}
			return;
		}

		if (e.metaKey && e.key === 'd') {
			e.preventDefault();
			wm.windows.forEach((w) => wm.minimize(w.id));
			return;
		}

		if (e.metaKey && e.key === 'a') {
			e.preventDefault();
			activitiesOpen = true;
			return;
		}

		if (e.key === 'F11' && !inInput) {
			e.preventDefault();
			if (document.fullscreenElement) {
				document.exitFullscreen();
			} else {
				document.documentElement.requestFullscreen();
			}
			return;
		}
	}

	function handleAltKeyUp(e: KeyboardEvent) {
		if (e.key === 'Alt' && altTabOpen && wm.windows.length > 0) {
			const win = wm.windows[altTabIndex];
			if (win) {
				wm.restore(win.id);
				wm.focus(win.id);
			}
			altTabOpen = false;
		}
	}

	function activitiesSelectWindow(id: string) {
		wm.restore(id);
		wm.focus(id);
		activitiesOpen = false;
	}

	function advanceTour() {
		if (tourStep < tourSteps.length - 1) {
			tourStep++;
		} else {
			sessionStore.dismissFirstRun();
		}
	}

	function skipTour() {
		sessionStore.dismissFirstRun();
	}

	const appIconPaths: Record<string, string> = {
		terminal: 'M2 4a2 2 0 012-2h16a2 2 0 012 2v16a2 2 0 01-2 2H4a2 2 0 01-2-2V4z M6 9l4 3-4 3 M11 15h6',
		'file-manager': 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z',
		'text-editor': 'M3 3h18v18H3V3z M7 8h10 M7 12h10 M7 16h6',
		lessons: 'M12 3L2 8l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
		settings: 'M12 15a3 3 0 100-6 3 3 0 000 6z'
	};
</script>

<svelte:window onkeydown={handleGlobalKey} onkeyup={handleAltKeyUp} />

<div class="desktop-root">
	<TopBar />

	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="desktop-surface"
		style="background: {appSettings.wallpaper}"
		oncontextmenu={onContextMenu}
		onclick={closeMenu}
		onkeydown={(e) => e.key === 'Escape' && closeMenu()}
		role="main"
	>
		<!-- Desktop icons -->
		<div class="desktop-icons" aria-label="Desktop">
			{#each desktopIcons as icon (icon.id)}
				<button
					class="desktop-icon"
					ondblclick={() => wm.open(icon.id)}
					onclick={(e) => e.stopPropagation()}
					aria-label={`Open ${icon.label}`}
				>
					<div class="di-graphic" aria-hidden="true">
						{#if icon.id === 'terminal'}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="6,9 10,12 6,15" stroke-linecap="round"/><line x1="11" y1="15" x2="17" y2="15" stroke-linecap="round"/></svg>
						{:else if icon.id === 'file-manager'}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>
						{:else if icon.id === 'text-editor'}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="7" y1="16" x2="12" y2="16"/></svg>
						{:else if icon.id === 'lessons'}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3L2 8l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
						{:else}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
						{/if}
					</div>
					<span class="di-label">{icon.label}</span>
				</button>
			{/each}

			{#each desktopEntries as entry (entry.name)}
				<button
					class="desktop-icon"
					ondblclick={() => {
						if (entry.node.type === 'dir') {
							wm.open('file-manager');
						} else {
							wm.open('text-editor', { file: `${DESKTOP_PATH}/${entry.name}` });
						}
					}}
					onclick={(e) => e.stopPropagation()}
					aria-label={entry.name}
				>
					<div class="di-graphic" aria-hidden="true">
						{#if entry.node.type === 'dir'}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>
						{:else}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="7" y1="16" x2="12" y2="16"/></svg>
						{/if}
					</div>
					<span class="di-label">{entry.name}</span>
				</button>
			{/each}
		</div>

		<!-- Windows -->
		{#each wm.windows as win (win.id)}
			<Window {win} {ctx} />
		{/each}

		<!-- Right-click context menu -->
		{#if contextMenu}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="context-menu"
				style="left:{Math.min(contextMenu.x, window.innerWidth - 180)}px;top:{Math.min(contextMenu.y, window.innerHeight - 200)}px"
				role="menu"
				onclick={(e) => e.stopPropagation()}
			>
				<button role="menuitem" onclick={() => menuAction(() => wm.open('terminal'))}>Open Terminal</button>
				<button role="menuitem" onclick={() => menuAction(() => wm.open('file-manager'))}>Open Files</button>
				<button role="menuitem" onclick={() => menuAction(() => wm.open('settings'))}>Change Wallpaper</button>
				<hr />
				<button role="menuitem" onclick={() => menuAction(() => { modal = { type: 'folder' }; })}>New Folder</button>
				<button role="menuitem" onclick={() => menuAction(() => { modal = { type: 'file' }; })}>New Text File</button>
			</div>
		{/if}

		<!-- Name dialog for new file/folder -->
		{#if modal}
			<NameDialog
				title={modal.type === 'folder' ? 'New Folder' : 'New File'}
				placeholder={modal.type === 'folder' ? 'Folder name' : 'File name'}
				onconfirm={(name) => {
					try {
						if (modal!.type === 'folder') ctx.fs.mkdir(`/home/student/Desktop/${name}`, ctx.permCtx);
						else ctx.fs.writeFile(`/home/student/Desktop/${name}`, '', ctx.permCtx);
					} catch { /* ignore */ }
					modal = null;
				}}
				oncancel={() => { modal = null; }}
			/>
		{/if}

		<!-- Activities Overview Overlay -->
		{#if activitiesOpen}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="activities-overlay"
				onclick={(e) => { if (e.target === e.currentTarget) activitiesOpen = false; }}
				role="dialog"
				aria-modal="true"
				aria-label="Activities overview"
			>
				<div class="activities-search-row">
					<input
						type="search"
						placeholder="Type to search..."
						class="activities-search"
						aria-label="Search"
						onclick={(e) => e.stopPropagation()}
					/>
				</div>
				{#if visibleWindows.length === 0}
					<div class="activities-empty">No open windows</div>
				{:else}
					<div class="activities-cards">
						{#each visibleWindows as win (win.id)}
							<button
								class="activities-card"
								onclick={() => activitiesSelectWindow(win.id)}
								aria-label="Switch to {win.title}"
							>
								<div class="activities-card-icon" aria-hidden="true">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
										<path d={appIconPaths[win.appId] ?? 'M3 3h18v18H3z'}/>
									</svg>
								</div>
								<div class="activities-card-title">{win.title}</div>
							</button>
						{/each}
					</div>
				{/if}
				<button class="activities-close" onclick={() => (activitiesOpen = false)} aria-label="Close activities">
					<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5l10 10M15 5l-10 10"/></svg>
				</button>
			</div>
		{/if}

		<!-- Alt+Tab Window Switcher -->
		{#if altTabOpen}
			<div class="alttab-overlay" role="dialog" aria-modal="true" aria-label="Window switcher">
				<div class="alttab-panel">
					{#if wm.windows.length === 0}
						<div class="alttab-empty">No open windows</div>
					{:else}
						{#each wm.windows as win, i (win.id)}
							<button
								class="alttab-card"
								class:alttab-active={i === altTabIndex}
								onclick={() => { wm.restore(win.id); wm.focus(win.id); altTabOpen = false; }}
								aria-label="{win.title}{i === altTabIndex ? ' (selected)' : ''}"
							>
								<div class="alttab-icon" aria-hidden="true">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
										<path d={appIconPaths[win.appId] ?? 'M3 3h18v18H3z'}/>
									</svg>
								</div>
								<div class="alttab-title">{win.title}</div>
							</button>
						{/each}
					{/if}
				</div>
				<div class="alttab-hint">Release Alt to switch · Esc to cancel</div>
			</div>
		{/if}
	</div>

	<Dock />

	<!-- First-run Welcome Tour -->
	{#if sessionStore.firstRun}
		<div class="tour-backdrop" role="dialog" aria-modal="true" aria-label="Welcome tour">
			<div class="tour-card">
				<div class="tour-step-indicator">
					{#each tourSteps as _, i}
						<span class="tour-dot" class:tour-dot-active={i === tourStep}></span>
					{/each}
				</div>
				<div class="tour-icon" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="32" height="32">
						{#if tourStep === 0}
							<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="6,9 10,12 6,15" stroke-linecap="round"/><line x1="11" y1="15" x2="17" y2="15" stroke-linecap="round"/>
						{:else if tourStep === 1}
							<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/>
						{:else if tourStep === 2}
							<path d="M12 3L2 8l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
						{:else}
							<rect x="2" y="3" width="20" height="5" rx="1"/><circle cx="4.5" cy="5.5" r="1" fill="currentColor"/><path d="M8 5.5h8"/>
						{/if}
					</svg>
				</div>
				<div class="tour-title">{tourSteps[tourStep].title}</div>
				<div class="tour-desc">{tourSteps[tourStep].desc}</div>
				<div class="tour-target-badge">{tourSteps[tourStep].target}</div>
				<div class="tour-actions">
					<button class="tour-skip" onclick={skipTour}>Skip</button>
					{#if tourStep < tourSteps.length - 1}
						<button class="tour-next" onclick={advanceTour}>Next →</button>
					{:else}
						<button class="tour-next" onclick={advanceTour}>Get Started!</button>
					{/if}
				</div>
			</div>
		</div>
	{/if}


</div>

<style>
	.desktop-root {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
	}

	.desktop-surface {
		flex: 1;
		position: relative;
		overflow: hidden;
		background: var(--desktop-bg);
	}

	.desktop-icons {
		position: absolute;
		top: 12px;
		right: 12px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		z-index: 1;
	}

	.desktop-icon {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 8px;
		border-radius: 8px;
		border: 1px solid transparent;
		background: transparent;
		cursor: pointer;
		width: 72px;
		text-align: center;
		transition: background 0.1s, border-color 0.1s;
		color: var(--desktop-icon-text);
	}
	.desktop-icon:hover {
		background: rgba(255, 255, 255, 0.08);
		border-color: rgba(255, 255, 255, 0.12);
	}
	.desktop-icon:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.di-graphic {
		width: 38px;
		height: 38px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.di-graphic :global(svg) {
		width: 100%;
		height: 100%;
		color: var(--desktop-icon-color);
		filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5));
	}

	.di-label {
		font-size: 0.68rem;
		line-height: 1.2;
		color: var(--desktop-icon-text);
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
		word-break: break-word;
	}

	.context-menu {
		position: absolute;
		z-index: 9999;
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
		padding: 4px;
		min-width: 160px;
	}
	.context-menu button {
		display: block;
		width: 100%;
		text-align: left;
		padding: 6px 12px;
		border: none;
		background: transparent;
		color: var(--text);
		border-radius: 4px;
		cursor: pointer;
		font-size: 0.82rem;
		transition: background 0.1s;
	}
	.context-menu button:hover { background: var(--surface3); }
	.context-menu hr {
		border: none;
		border-top: 1px solid var(--border);
		margin: 4px 0;
	}

	/* Activities Overview */
	.activities-overlay {
		position: absolute;
		inset: 0;
		z-index: 9000;
		background: rgba(0, 0, 0, 0.7);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 48px;
		gap: 32px;
	}

	.activities-search-row {
		width: 100%;
		max-width: 420px;
	}

	.activities-search {
		width: 100%;
		box-sizing: border-box;
		padding: 10px 16px;
		border-radius: 24px;
		border: 1px solid rgba(255, 255, 255, 0.2);
		background: rgba(255, 255, 255, 0.1);
		color: #fff;
		font-size: 0.9rem;
		outline: none;
		backdrop-filter: blur(8px);
	}
	.activities-search::placeholder { color: rgba(255, 255, 255, 0.45); }
	.activities-search:focus { border-color: rgba(255, 255, 255, 0.4); }

	.activities-empty {
		color: rgba(255, 255, 255, 0.5);
		font-size: 1rem;
	}

	.activities-cards {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
		justify-content: center;
		max-width: 900px;
	}

	.activities-card {
		width: 200px;
		height: 150px;
		background: rgba(255, 255, 255, 0.1);
		border: 1px solid rgba(255, 255, 255, 0.15);
		border-radius: 12px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		cursor: pointer;
		color: #fff;
		transition: background 0.15s, border-color 0.15s, transform 0.1s;
		backdrop-filter: blur(8px);
	}
	.activities-card:hover {
		background: rgba(255, 255, 255, 0.18);
		border-color: rgba(255, 255, 255, 0.3);
		transform: scale(1.03);
	}

	.activities-card-icon {
		width: 40px;
		height: 40px;
		opacity: 0.85;
	}
	.activities-card-icon :global(svg) {
		width: 100%;
		height: 100%;
	}

	.activities-card-title {
		font-size: 0.82rem;
		font-weight: 500;
		color: rgba(255, 255, 255, 0.9);
		text-align: center;
		padding: 0 8px;
	}

	.activities-close {
		position: absolute;
		top: 12px;
		right: 16px;
		background: rgba(255, 255, 255, 0.1);
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: 50%;
		width: 32px;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		color: #fff;
		transition: background 0.15s;
	}
	.activities-close:hover { background: rgba(255, 255, 255, 0.2); }

	/* Alt+Tab Switcher */
	.alttab-overlay {
		position: absolute;
		inset: 0;
		z-index: 9500;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		pointer-events: none;
	}

	.alttab-panel {
		display: flex;
		gap: 12px;
		background: rgba(0, 0, 0, 0.75);
		border: 1px solid rgba(255, 255, 255, 0.15);
		border-radius: 16px;
		padding: 16px;
		backdrop-filter: blur(20px);
		pointer-events: all;
		max-width: 90vw;
		flex-wrap: wrap;
		justify-content: center;
	}

	.alttab-empty {
		color: rgba(255, 255, 255, 0.5);
		font-size: 0.85rem;
		padding: 8px;
	}

	.alttab-card {
		width: 100px;
		height: 80px;
		background: rgba(255, 255, 255, 0.08);
		border: 2px solid transparent;
		border-radius: 10px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		cursor: pointer;
		color: rgba(255, 255, 255, 0.85);
		transition: background 0.1s;
	}
	.alttab-card.alttab-active {
		border-color: var(--accent);
		background: rgba(255, 255, 255, 0.14);
	}

	.alttab-icon {
		width: 28px;
		height: 28px;
		opacity: 0.8;
	}
	.alttab-icon :global(svg) { width: 100%; height: 100%; }

	.alttab-title {
		font-size: 0.68rem;
		text-align: center;
		padding: 0 4px;
		line-height: 1.2;
	}

	.alttab-hint {
		font-size: 0.7rem;
		color: rgba(255, 255, 255, 0.4);
		pointer-events: none;
	}

	/* First-run Tour */
	.tour-backdrop {
		position: absolute;
		inset: 0;
		z-index: 9800;
		background: rgba(0, 0, 0, 0.55);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.tour-card {
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 16px;
		padding: 28px 32px;
		max-width: 360px;
		width: 90%;
		box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		text-align: center;
	}

	.tour-step-indicator {
		display: flex;
		gap: 6px;
	}

	.tour-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--border);
		transition: background 0.2s;
	}
	.tour-dot.tour-dot-active { background: var(--accent); }

	.tour-icon {
		color: var(--accent);
		margin: 4px 0;
	}

	.tour-title {
		font-size: 1.05rem;
		font-weight: 700;
		color: var(--text);
	}

	.tour-desc {
		font-size: 0.83rem;
		color: var(--text);
		opacity: 0.8;
		line-height: 1.5;
	}

	.tour-target-badge {
		background: var(--surface3);
		border: 1px solid var(--border);
		border-radius: 20px;
		padding: 4px 14px;
		font-size: 0.75rem;
		color: var(--accent);
		font-weight: 600;
		letter-spacing: 0.03em;
	}

	.tour-actions {
		display: flex;
		gap: 10px;
		margin-top: 4px;
		width: 100%;
		justify-content: center;
	}

	.tour-skip {
		padding: 8px 20px;
		border-radius: 8px;
		border: 1px solid var(--border);
		background: transparent;
		color: var(--text);
		font-size: 0.82rem;
		cursor: pointer;
		opacity: 0.7;
		transition: opacity 0.15s;
	}
	.tour-skip:hover { opacity: 1; }

	.tour-next {
		padding: 8px 22px;
		border-radius: 8px;
		border: none;
		background: var(--accent);
		color: #fff;
		font-size: 0.85rem;
		font-weight: 600;
		cursor: pointer;
		transition: opacity 0.15s;
	}
	.tour-next:hover { opacity: 0.88; }
</style>
