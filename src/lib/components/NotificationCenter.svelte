<script lang="ts">
	import { notifications } from '$lib/os/notifications.svelte.js';

	function formatTime(ts: number): string {
		const diffMs = Date.now() - ts;
		const mins = Math.floor(diffMs / 60_000);
		if (mins < 1) return 'just now';
		if (mins < 60) return `${mins}m ago`;
		const hrs = Math.floor(mins / 60);
		if (hrs < 24) return `${hrs}h ago`;
		return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
	}

	let now = $state(Date.now());
	$effect(() => {
		const id = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(id);
	});
</script>

<div class="nc-panel" role="region" aria-label="Notification center">
	<div class="nc-header">
		<span class="nc-title">Notifications</span>
		<div class="nc-header-actions">
			{#if notifications.notifications.length > 0}
				<button class="nc-action-btn" onclick={() => notifications.markAllRead()}>
					Mark all read
				</button>
				<button class="nc-action-btn nc-action-btn--muted" onclick={() => notifications.clear()}>
					Clear all
				</button>
			{/if}
		</div>
	</div>

	<div class="nc-list">
		{#if notifications.notifications.length === 0}
			<p class="nc-empty">No notifications</p>
		{:else}
			{#each notifications.notifications as n (n.id)}
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<div
					class="nc-item"
					class:unread={!n.read}
					role="listitem"
					onclick={() => notifications.markRead(n.id)}
					onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') notifications.markRead(n.id); }}
					tabindex="0"
					aria-label="{n.read ? '' : 'Unread: '}{n.title}"
				>
					{#if !n.read}
						<span class="nc-unread-dot" aria-hidden="true"></span>
					{/if}
					<div class="nc-item-content">
						<span class="nc-item-title">{n.title}</span>
						{#if n.body}
							<span class="nc-item-body">{n.body}</span>
						{/if}
						<span class="nc-item-time">{formatTime(n.timestamp)}</span>
					</div>
				</div>
			{/each}
		{/if}
	</div>
</div>

<style>
	.nc-panel {
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 8px;
		width: 300px;
		max-height: 420px;
		display: flex;
		flex-direction: column;
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35);
		overflow: hidden;
	}

	.nc-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 10px 14px;
		border-bottom: 1px solid var(--border);
		flex-shrink: 0;
	}

	.nc-title {
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--text);
	}

	.nc-header-actions {
		display: flex;
		gap: 6px;
	}

	.nc-action-btn {
		background: transparent;
		border: none;
		color: var(--accent);
		cursor: pointer;
		font-size: 0.72rem;
		padding: 2px 4px;
		border-radius: 3px;
	}
	.nc-action-btn:hover { background: rgba(255,255,255,0.07); }
	.nc-action-btn--muted { color: var(--text-muted); }

	.nc-list {
		overflow-y: auto;
		flex: 1;
		scrollbar-width: thin;
	}
	.nc-list::-webkit-scrollbar { width: 4px; }
	.nc-list::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

	.nc-empty {
		font-size: 0.8rem;
		color: var(--text-muted);
		text-align: center;
		padding: 24px 0;
		margin: 0;
	}

	.nc-item {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 10px 14px;
		border-bottom: 1px solid var(--border);
		cursor: pointer;
		transition: background 0.1s;
		position: relative;
	}
	.nc-item:last-child { border-bottom: none; }
	.nc-item:hover { background: var(--surface3); }
	.nc-item.unread { background: rgba(122, 162, 247, 0.06); }
	.nc-item:focus { outline: 2px solid var(--accent); outline-offset: -2px; }

	.nc-unread-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--accent);
		flex-shrink: 0;
		margin-top: 4px;
	}

	.nc-item-content {
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1;
		min-width: 0;
	}

	.nc-item-title {
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.nc-item-body {
		font-size: 0.74rem;
		color: var(--text-muted);
		line-height: 1.4;
		word-break: break-word;
	}

	.nc-item-time {
		font-size: 0.68rem;
		color: var(--text-muted);
		opacity: 0.7;
		margin-top: 1px;
	}
</style>
