<script lang="ts">
	import { onMount } from 'svelte';
	import { simCtx } from '$lib/os/context.svelte.js';
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { registerAllApps } from '$lib/os/apps.js';
	import { PINNED_APP_IDS } from '$lib/os/app-registry.js';
	import Desktop from '$lib/components/Desktop.svelte';
	import LockScreen from '$lib/components/LockScreen.svelte';
	import NotificationToast from '$lib/components/NotificationToast.svelte';

	onMount(async () => {
		registerAllApps();
		await simCtx.init();
		wm.loadLayout(PINNED_APP_IDS);
	});
</script>

<svelte:head>
	<title>Linux Simulator</title>
</svelte:head>

{#if simCtx.initialized}
	<Desktop ctx={simCtx} />
	<LockScreen />
	<NotificationToast />
{:else}
	<div class="boot-screen" aria-label="Loading Linux Simulator" role="status">
		<div class="boot-inner">
			<div class="boot-logo" aria-hidden="true">
				<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48">
					<rect x="4" y="8" width="40" height="28" rx="3"/>
					<polyline points="10,22 18,28 10,34" stroke-linecap="round" stroke-linejoin="round"/>
					<line x1="22" y1="34" x2="36" y2="34" stroke-linecap="round"/>
					<line x1="18" y1="42" x2="30" y2="42" stroke-linecap="round" stroke-width="2"/>
					<line x1="24" y1="36" x2="24" y2="42" stroke-linecap="round" stroke-width="2"/>
				</svg>
			</div>
			<p class="boot-text">Linux Simulator</p>
			<div class="boot-spinner" aria-hidden="true">
				<div class="spinner-dot"></div>
				<div class="spinner-dot"></div>
				<div class="spinner-dot"></div>
			</div>
		</div>
	</div>
{/if}

<style>
	.boot-screen {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		background: var(--desktop-bg);
		color: var(--text);
	}

	.boot-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
	}

	.boot-logo { color: var(--accent); opacity: 0.9; }

	.boot-text {
		font-size: 1.1rem;
		color: var(--text-muted);
		letter-spacing: 0.05em;
		margin: 0;
	}

	.boot-spinner {
		display: flex;
		gap: 6px;
	}

	.spinner-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent);
		animation: pulse 1.2s ease-in-out infinite;
	}
	.spinner-dot:nth-child(2) { animation-delay: 0.2s; }
	.spinner-dot:nth-child(3) { animation-delay: 0.4s; }

	@keyframes pulse {
		0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
		40% { opacity: 1; transform: scale(1); }
	}
</style>
