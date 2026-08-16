<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import type { AppContext } from '$lib/os/app-registry.js';
	import Window from './Window.svelte';
	import Taskbar from './Taskbar.svelte';

	let { ctx }: { ctx: AppContext } = $props();

	interface ContextMenuState { x: number; y: number }
	let contextMenu = $state<ContextMenuState | null>(null);

	const desktopIcons = [
		{ id: 'terminal', label: 'Terminal' },
		{ id: 'file-manager', label: 'Files' },
		{ id: 'text-editor', label: 'Text Editor' },
		{ id: 'lessons', label: 'Lessons' },
		{ id: 'settings', label: 'Settings' }
	];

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
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="desktop-root">
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="desktop-surface"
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
				style="left:{Math.min(contextMenu.x, window.innerWidth - 180)}px;top:{Math.min(contextMenu.y, window.innerHeight - 160)}px"
				role="menu"
				onclick={(e) => e.stopPropagation()}
			>
				<button role="menuitem" onclick={() => menuAction(() => wm.open('terminal'))}>Open Terminal</button>
				<button role="menuitem" onclick={() => menuAction(() => wm.open('file-manager'))}>Open Files</button>
				<hr />
				<button role="menuitem" onclick={() => menuAction(() => {
					const name = window.prompt('Folder name:');
					if (!name?.trim()) return;
					try { ctx.fs.mkdir(`/home/student/Desktop/${name.trim()}`, ctx.permCtx); } catch { /* ignore */ }
				})}>New Folder</button>
				<button role="menuitem" onclick={() => menuAction(() => {
					const name = window.prompt('File name:');
					if (!name?.trim()) return;
					try { ctx.fs.writeFile(`/home/student/Desktop/${name.trim()}`, '', ctx.permCtx); } catch { /* ignore */ }
				})}>New Text File</button>
			</div>
		{/if}
	</div>

	<Taskbar />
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
		top: 16px;
		right: 16px;
		display: flex;
		flex-direction: column;
		gap: 8px;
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
		width: 76px;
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
		width: 40px;
		height: 40px;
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
		font-size: 0.7rem;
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
</style>
