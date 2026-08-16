<script lang="ts">
	import { getApp, type AppContext } from '$lib/os/app-registry.js';
	import { wm, type WindowState } from '$lib/os/window-manager.svelte.js';

	let { win, ctx }: { win: WindowState; ctx: AppContext } = $props();

	let contentEl = $state<HTMLElement | null>(null);
	const app = $derived(getApp(win.appId));
	const isFocused = $derived(wm.focusedId === win.id);

	$effect(() => {
		if (!contentEl || !app) return;
		const cleanup = app.mount(contentEl, ctx, { ...(win.initialProps ?? {}), winId: win.id });
		return cleanup;
	});

	type ResizeHandle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

	function startDrag(e: MouseEvent) {
		if (e.button !== 0 || win.maximized) return;
		e.preventDefault();
		const startX = e.clientX - win.x;
		const startY = e.clientY - win.y;

		function onMove(e: MouseEvent) {
			wm.move(win.id, e.clientX - startX, e.clientY - startY);
		}
		function onUp() {
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			document.body.style.userSelect = '';
			wm.saveLayout();
		}
		document.body.style.userSelect = 'none';
		window.addEventListener('mousemove', onMove);
		window.addEventListener('mouseup', onUp);
	}

	function startResize(e: MouseEvent, handle: ResizeHandle) {
		if (e.button !== 0 || win.maximized) return;
		e.preventDefault();
		e.stopPropagation();

		const startMouseX = e.clientX;
		const startMouseY = e.clientY;
		const startX = win.x;
		const startY = win.y;
		const startW = win.width;
		const startH = win.height;
		const minW = app?.minWidth ?? 200;
		const minH = app?.minHeight ?? 150;

		function onMove(e: MouseEvent) {
			const dx = e.clientX - startMouseX;
			const dy = e.clientY - startMouseY;
			let x = startX,
				y = startY,
				w = startW,
				h = startH;

			if (handle.includes('e')) w = Math.max(startW + dx, minW);
			if (handle.includes('w')) {
				w = Math.max(startW - dx, minW);
				x = startX + startW - w;
			}
			if (handle.includes('s')) h = Math.max(startH + dy, minH);
			if (handle.includes('n')) {
				h = Math.max(startH - dy, minH);
				y = startY + startH - h;
			}
			wm.resize(win.id, x, y, w, h);
		}
		function onUp() {
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			document.body.style.userSelect = '';
			wm.saveLayout();
		}
		document.body.style.userSelect = 'none';
		window.addEventListener('mousemove', onMove);
		window.addEventListener('mouseup', onUp);
	}

	function onWindowPointerDown() {
		if (!isFocused) wm.focus(win.id);
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="window"
	class:focused={isFocused}
	class:minimized={win.minimized}
	class:maximized={win.maximized}
	style="left:{win.x}px;top:{win.y}px;width:{win.width}px;height:{win.height}px;z-index:{win.zIndex}"
	onmousedown={onWindowPointerDown}
>
	<!-- Resize handles -->
	<div class="rh rh-n" onmousedown={(e) => startResize(e, 'n')} role="separator" aria-label="Resize north"></div>
	<div class="rh rh-ne" onmousedown={(e) => startResize(e, 'ne')} role="separator" aria-label="Resize north-east"></div>
	<div class="rh rh-e" onmousedown={(e) => startResize(e, 'e')} role="separator" aria-label="Resize east"></div>
	<div class="rh rh-se" onmousedown={(e) => startResize(e, 'se')} role="separator" aria-label="Resize south-east"></div>
	<div class="rh rh-s" onmousedown={(e) => startResize(e, 's')} role="separator" aria-label="Resize south"></div>
	<div class="rh rh-sw" onmousedown={(e) => startResize(e, 'sw')} role="separator" aria-label="Resize south-west"></div>
	<div class="rh rh-w" onmousedown={(e) => startResize(e, 'w')} role="separator" aria-label="Resize west"></div>
	<div class="rh rh-nw" onmousedown={(e) => startResize(e, 'nw')} role="separator" aria-label="Resize north-west"></div>

	<!-- Title bar -->
	<div class="titlebar" onmousedown={startDrag} ondblclick={() => wm.toggleMaximize(win.id)}>
		<span class="win-icon">{@html app?.icon ?? ''}</span>
		<span class="win-title">{win.title}</span>
		<div class="win-controls">
			<button
				class="wc wc-min"
				onclick={(e) => { e.stopPropagation(); wm.minimize(win.id); }}
				aria-label="Minimize"
				title="Minimize"
			>
				<svg width="10" height="10" viewBox="0 0 10 10"><line x1="1" y1="5" x2="9" y2="5" stroke="currentColor" stroke-width="1.5"/></svg>
			</button>
			<button
				class="wc wc-max"
				onclick={(e) => { e.stopPropagation(); wm.toggleMaximize(win.id); }}
				aria-label={win.maximized ? 'Restore' : 'Maximize'}
				title={win.maximized ? 'Restore' : 'Maximize'}
			>
				{#if win.maximized}
					<svg width="10" height="10" viewBox="0 0 10 10">
						<rect x="3" y="1" width="6" height="6" fill="none" stroke="currentColor" stroke-width="1.2"/>
						<rect x="1" y="3" width="6" height="6" fill="var(--win-bg)" stroke="currentColor" stroke-width="1.2"/>
					</svg>
				{:else}
					<svg width="10" height="10" viewBox="0 0 10 10"><rect x="1" y="1" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
				{/if}
			</button>
			<button
				class="wc wc-close"
				onclick={(e) => { e.stopPropagation(); wm.close(win.id); }}
				aria-label="Close"
				title="Close"
			>
				<svg width="10" height="10" viewBox="0 0 10 10">
					<line x1="1.5" y1="1.5" x2="8.5" y2="8.5" stroke="currentColor" stroke-width="1.5"/>
					<line x1="8.5" y1="1.5" x2="1.5" y2="8.5" stroke="currentColor" stroke-width="1.5"/>
				</svg>
			</button>
		</div>
	</div>

	<!-- App content -->
	<div class="win-content" bind:this={contentEl}></div>
</div>

<style>
	.window {
		position: absolute;
		display: flex;
		flex-direction: column;
		background: var(--win-bg);
		border: 1px solid var(--win-border);
		border-radius: 8px;
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
		overflow: hidden;
		min-width: 200px;
		min-height: 150px;
	}
	.window.minimized { display: none; }
	.window.maximized { border-radius: 0; border: none; }
	.window.focused { box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 0 0 1px var(--accent); }

	/* Resize handles */
	.rh {
		position: absolute;
		z-index: 10;
	}
	.rh-n  { top: -4px; left: 8px; right: 8px; height: 8px; cursor: ns-resize; }
	.rh-s  { bottom: -4px; left: 8px; right: 8px; height: 8px; cursor: ns-resize; }
	.rh-w  { left: -4px; top: 8px; bottom: 8px; width: 8px; cursor: ew-resize; }
	.rh-e  { right: -4px; top: 8px; bottom: 8px; width: 8px; cursor: ew-resize; }
	.rh-nw { top: -4px; left: -4px; width: 12px; height: 12px; cursor: nw-resize; }
	.rh-ne { top: -4px; right: -4px; width: 12px; height: 12px; cursor: ne-resize; }
	.rh-sw { bottom: -4px; left: -4px; width: 12px; height: 12px; cursor: sw-resize; }
	.rh-se { bottom: -4px; right: -4px; width: 12px; height: 12px; cursor: se-resize; }

	.titlebar {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 0 8px;
		height: 32px;
		background: var(--win-titlebar);
		cursor: default;
		flex-shrink: 0;
		user-select: none;
	}
	.window.focused .titlebar { background: var(--win-titlebar-active); }

	.win-icon { display: flex; align-items: center; opacity: 0.8; flex-shrink: 0; }
	.win-icon :global(svg) { width: 16px; height: 16px; }

	.win-title {
		flex: 1;
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--win-title-text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.win-controls {
		display: flex;
		gap: 4px;
		flex-shrink: 0;
	}

	.wc {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: none;
		cursor: pointer;
		color: var(--win-ctrl-icon);
		transition: background 0.1s;
		padding: 0;
	}
	.wc-min  { background: var(--win-ctrl-min-bg); }
	.wc-max  { background: var(--win-ctrl-max-bg); }
	.wc-close { background: var(--win-ctrl-close-bg); }
	.wc:hover { filter: brightness(1.2); }

	.win-content {
		flex: 1;
		overflow: hidden;
		position: relative;
	}
</style>
