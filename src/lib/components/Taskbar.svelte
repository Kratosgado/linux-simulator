<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { getPinnedApps } from '$lib/os/app-registry.js';

	const pinnedApps = getPinnedApps();

	let now = $state(new Date());
	$effect(() => {
		const id = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(id);
	});

	const timeStr = $derived(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
	const dateStr = $derived(now.toLocaleDateString([], { month: 'short', day: 'numeric' }));
</script>

<div class="taskbar" role="toolbar" aria-label="Taskbar">
	<!-- Pinned app launchers -->
	<div class="tb-section tb-launchers">
		{#each pinnedApps as app (app.id)}
			{@const hasWins = wm.windows.some((w) => w.appId === app.id)}
			<button
				class="launcher"
				class:has-windows={hasWins}
				onclick={() => wm.open(app.id)}
				title={app.title}
				aria-label={`Launch ${app.title}`}
			>
				<span class="launcher-icon">{@html app.icon}</span>
				{#if hasWins}<span class="launcher-dot"></span>{/if}
			</button>
		{/each}
	</div>

	<div class="tb-divider"></div>

	<!-- Open window buttons -->
	<div class="tb-section tb-windows">
		{#each wm.windows as win (win.id)}
			<button
				class="win-btn"
				class:active={win.id === wm.focusedId && !win.minimized}
				class:minimized={win.minimized}
				onclick={() => {
					if (win.minimized) {
						wm.restore(win.id);
					} else if (win.id === wm.focusedId) {
						wm.minimize(win.id);
					} else {
						wm.focus(win.id);
					}
				}}
				title={win.title}
			>
				<span class="win-btn-label">{win.title}</span>
			</button>
		{/each}
	</div>

	<!-- Right section: lessons + clock -->
	<div class="tb-section tb-right">
		<span class="lessons-badge" title="Lesson progress">0/9</span>
		<div class="clock">
			<span class="clock-time">{timeStr}</span>
			<span class="clock-date">{dateStr}</span>
		</div>
	</div>
</div>

<style>
	.taskbar {
		height: 48px;
		background: var(--taskbar-bg);
		border-top: 1px solid var(--taskbar-border);
		display: flex;
		align-items: center;
		padding: 0 8px;
		gap: 4px;
		flex-shrink: 0;
		backdrop-filter: blur(12px);
	}

	.tb-section { display: flex; align-items: center; gap: 2px; }
	.tb-launchers { gap: 4px; }
	.tb-windows { flex: 1; gap: 4px; overflow: hidden; }
	.tb-right { margin-left: auto; gap: 8px; flex-shrink: 0; }

	.tb-divider {
		width: 1px;
		height: 24px;
		background: var(--taskbar-border);
		margin: 0 4px;
		flex-shrink: 0;
	}

	.launcher {
		position: relative;
		width: 36px;
		height: 36px;
		border-radius: 8px;
		border: none;
		background: transparent;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: background 0.15s;
		color: var(--taskbar-icon);
	}
	.launcher:hover { background: var(--taskbar-hover); }
	.launcher.has-windows { background: var(--taskbar-active-bg); }

	.launcher-icon { display: flex; }
	.launcher-icon :global(svg) { width: 20px; height: 20px; }

	.launcher-dot {
		position: absolute;
		bottom: 3px;
		left: 50%;
		transform: translateX(-50%);
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--accent);
	}

	.win-btn {
		height: 28px;
		padding: 0 10px;
		border-radius: 6px;
		border: 1px solid transparent;
		background: var(--taskbar-btn-bg);
		color: var(--taskbar-btn-text);
		cursor: pointer;
		font-size: 0.75rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 140px;
		transition: background 0.1s;
	}
	.win-btn:hover { background: var(--taskbar-hover); }
	.win-btn.active {
		background: var(--taskbar-active-bg);
		border-color: var(--accent);
		color: var(--accent);
	}
	.win-btn.minimized { opacity: 0.6; }

	.win-btn-label { pointer-events: none; }

	.lessons-badge {
		font-size: 0.7rem;
		color: var(--text-muted);
		background: var(--surface2);
		padding: 2px 7px;
		border-radius: 10px;
		border: 1px solid var(--border);
		white-space: nowrap;
	}

	.clock {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		min-width: 52px;
	}
	.clock-time { font-size: 0.8rem; color: var(--text); font-weight: 500; }
	.clock-date { font-size: 0.65rem; color: var(--text-muted); }
</style>
