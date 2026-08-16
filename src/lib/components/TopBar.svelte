<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { lessonProgress } from '$lib/apps/lessons/store.svelte.js';

	let now = $state(new Date());
	$effect(() => {
		const id = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(id);
	});

	const weekday = $derived(now.toLocaleDateString([], { weekday: 'short' }));
	const dayMonth = $derived(
		now.toLocaleDateString([], { day: 'numeric', month: 'short' })
	);
	const timeStr = $derived(
		now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
	);

	const focusedWin = $derived(wm.windows.find((w) => w.id === wm.focusedId && !w.minimized));
</script>

<div class="topbar" role="banner">
	<!-- Left: Activities + focused app -->
	<div class="tb-left">
		<button
			class="activities-btn"
			onclick={() => wm.windows.length === 0 ? null : wm.minimize(wm.focusedId ?? '')}
			title="Activities"
			aria-label="Activities overview"
		>
			<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
				<rect x="0" y="0" width="6" height="6" rx="1"/>
				<rect x="8" y="0" width="6" height="6" rx="1"/>
				<rect x="0" y="8" width="6" height="6" rx="1"/>
				<rect x="8" y="8" width="6" height="6" rx="1"/>
			</svg>
		</button>
		{#if focusedWin}
			<span class="focused-app" aria-label="Active application">{focusedWin.title}</span>
		{/if}
	</div>

	<!-- Center: Clock -->
	<div class="tb-center">
		<button class="clock-btn" aria-label="Date and time">
			<span class="clock-weekday">{weekday}</span>
			<span class="clock-daymonth">{dayMonth}</span>
			<span class="clock-time">{timeStr}</span>
		</button>
	</div>

	<!-- Right: System tray -->
	<div class="tb-right">
		<!-- Lessons progress -->
		<button class="tray-btn lessons-badge" title="Lesson progress" aria-label="Lesson progress: {lessonProgress.completedCount} of {lessonProgress.totalSteps} steps">
			<svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
				<path d="M10 2.5L2 7l8 4.5L18 7 10 2.5z"/>
				<path d="M2 14l8 4.5L18 14"/>
				<path d="M2 10.5l8 4.5 8-4.5"/>
			</svg>
			<span>{lessonProgress.completedCount}/{lessonProgress.totalSteps}</span>
		</button>

		<!-- Network icon -->
		<button class="tray-btn" title="Network: Connected" aria-label="Network connected">
			<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
				<path d="M1 7.5c5-5 13-5 18 0"/>
				<path d="M4 10.5c3.5-3.5 8.5-3.5 12 0"/>
				<path d="M7.5 13.5c1.5-1.5 3.5-1.5 5 0"/>
				<circle cx="10" cy="16.5" r="1" fill="currentColor"/>
			</svg>
		</button>

		<!-- Volume icon -->
		<button class="tray-btn" title="Volume" aria-label="Volume">
			<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
				<polygon points="2,7 6,7 11,3 11,17 6,13 2,13" fill="currentColor" stroke="none" opacity="0.7"/>
				<path d="M14 6c1.5 1 2.5 2.5 2.5 4s-1 3-2.5 4"/>
				<path d="M16.5 4c2 1.5 3.5 3.5 3.5 6s-1.5 4.5-3.5 6"/>
			</svg>
		</button>

		<!-- Battery -->
		<button class="tray-btn battery-btn" title="Battery: 98%" aria-label="Battery 98%">
			<svg width="18" height="11" viewBox="0 0 22 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
				<rect x="0.6" y="0.6" width="18" height="10.8" rx="2"/>
				<line x1="19.6" y1="4" x2="21.4" y2="4" stroke="currentColor" stroke-width="1.5"/>
				<line x1="19.6" y1="8" x2="21.4" y2="8" stroke="currentColor" stroke-width="1.5"/>
				<rect x="2" y="2" width="15.4" height="8" rx="1" fill="var(--battery-fill, #9ece6a)" stroke="none"/>
			</svg>
			<span class="battery-pct">98%</span>
		</button>
	</div>
</div>

<style>
	.topbar {
		height: 28px;
		background: var(--topbar-bg);
		border-bottom: 1px solid var(--topbar-border);
		display: flex;
		align-items: center;
		padding: 0 6px;
		flex-shrink: 0;
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
		z-index: 10000;
		position: relative;
	}

	.tb-left {
		display: flex;
		align-items: center;
		gap: 6px;
		flex: 1;
		min-width: 0;
	}

	.tb-center {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
	}

	.tb-right {
		display: flex;
		align-items: center;
		gap: 2px;
		flex: 1;
		justify-content: flex-end;
	}

	.activities-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 4px;
		border: none;
		background: transparent;
		color: var(--topbar-icon);
		cursor: pointer;
		transition: background 0.15s;
		flex-shrink: 0;
	}
	.activities-btn:hover { background: var(--topbar-hover); }

	.focused-app {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--topbar-text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 160px;
	}

	.clock-btn {
		display: flex;
		align-items: center;
		gap: 5px;
		border: none;
		background: transparent;
		cursor: pointer;
		padding: 2px 8px;
		border-radius: 4px;
		transition: background 0.15s;
		white-space: nowrap;
	}
	.clock-btn:hover { background: var(--topbar-hover); }

	.clock-weekday,
	.clock-daymonth,
	.clock-time {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--topbar-text);
	}

	.tray-btn {
		display: flex;
		align-items: center;
		gap: 3px;
		padding: 2px 6px;
		border: none;
		background: transparent;
		color: var(--topbar-icon);
		cursor: pointer;
		border-radius: 4px;
		font-size: 0.72rem;
		transition: background 0.15s;
		height: 22px;
	}
	.tray-btn:hover { background: var(--topbar-hover); }

	.lessons-badge {
		color: var(--topbar-icon);
	}

	.battery-btn { color: var(--topbar-icon); }
	.battery-pct { font-size: 0.72rem; color: var(--topbar-text); font-weight: 500; }
</style>
