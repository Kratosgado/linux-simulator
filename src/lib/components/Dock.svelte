<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { getPinnedApps } from '$lib/os/app-registry.js';

	const pinnedApps = getPinnedApps();

	function handleAppClick(appId: string) {
		const wins = wm.windows.filter((w) => w.appId === appId);
		if (wins.length === 0) {
			wm.open(appId);
			return;
		}
		const focused = wins.find((w) => w.id === wm.focusedId && !w.minimized);
		if (focused) {
			wm.minimize(focused.id);
		} else {
			const visible = wins.find((w) => !w.minimized);
			if (visible) {
				wm.focus(visible.id);
			} else {
				wm.restore(wins[0].id);
			}
		}
	}
</script>

<div class="dock-wrapper" role="toolbar" aria-label="Application dock">
	<div class="dock">
		{#each pinnedApps as app (app.id)}
			{@const wins = wm.windows.filter((w) => w.appId === app.id)}
			{@const hasActive = wins.some((w) => !w.minimized && w.id === wm.focusedId)}
			{@const hasWindows = wins.length > 0}
			<div class="dock-item-wrapper">
				<button
					class="dock-item"
					class:has-windows={hasWindows}
					class:is-active={hasActive}
					onclick={() => handleAppClick(app.id)}
					title={app.title}
					aria-label={app.title}
				>
					<span class="dock-icon">{@html app.icon}</span>
				</button>
				{#if hasWindows}
					<span class="dock-dot" aria-hidden="true"></span>
				{/if}
			</div>
		{/each}
	</div>
</div>

<style>
	.dock-wrapper {
		position: fixed;
		bottom: 8px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 9000;
		pointer-events: none;
	}

	.dock {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 6px 10px;
		background: var(--dock-bg);
		border: 1px solid var(--dock-border);
		border-radius: 16px;
		box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4), 0 1px 0 rgba(255,255,255,0.05) inset;
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		pointer-events: all;
	}

	.dock-item-wrapper {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3px;
	}

	.dock-item {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: 10px;
		border: none;
		background: transparent;
		cursor: pointer;
		color: var(--dock-icon);
		transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.15s;
		position: relative;
	}

	.dock-item:hover {
		transform: scale(1.15) translateY(-3px);
		background: var(--dock-hover);
	}

	.dock-item.has-windows {
		background: var(--dock-active-bg);
	}

	.dock-item.is-active {
		background: var(--dock-focused-bg);
	}

	.dock-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		pointer-events: none;
	}

	.dock-icon :global(svg) {
		width: 26px;
		height: 26px;
	}

	.dock-dot {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--accent);
		flex-shrink: 0;
		position: absolute;
		bottom: -7px;
		left: 50%;
		transform: translateX(-50%);
	}

	.dock-item:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
