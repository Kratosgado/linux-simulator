<script lang="ts">
	import { notifications } from '$lib/os/notifications.svelte.js';

	interface Toast {
		id: string;
		title: string;
		body?: string;
		timer: ReturnType<typeof setTimeout>;
	}

	let toasts = $state<Toast[]>([]);

	$effect(() => {
		const latest = notifications.notifications[0];
		if (!latest || toasts.find((t) => t.id === latest.id)) return;
		const timer = setTimeout(() => removeToast(latest.id), 4000);
		toasts = [{ id: latest.id, title: latest.title, body: latest.body, timer }, ...toasts];
	});

	function removeToast(id: string) {
		const t = toasts.find((t) => t.id === id);
		if (t) clearTimeout(t.timer);
		toasts = toasts.filter((t) => t.id !== id);
	}
</script>

<div class="toast-container" aria-live="polite" aria-label="Notifications">
	{#each toasts as toast (toast.id)}
		<div class="toast" role="alert">
			<div class="toast-content">
				<span class="toast-title">{toast.title}</span>
				{#if toast.body}
					<span class="toast-body">{toast.body}</span>
				{/if}
			</div>
			<button
				class="toast-close"
				onclick={() => removeToast(toast.id)}
				aria-label="Dismiss notification"
			>×</button>
		</div>
	{/each}
</div>

<style>
	.toast-container {
		position: fixed;
		top: 36px;
		right: 12px;
		z-index: 99990;
		display: flex;
		flex-direction: column;
		gap: 8px;
		pointer-events: none;
	}

	.toast {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 10px 14px;
		max-width: 300px;
		box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35);
		pointer-events: all;
		animation: slideIn 0.22s ease-out;
	}

	.toast-content {
		display: flex;
		flex-direction: column;
		gap: 3px;
		flex: 1;
		min-width: 0;
	}

	.toast-title {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.toast-body {
		font-size: 0.75rem;
		color: var(--text-muted);
		line-height: 1.4;
		word-break: break-word;
	}

	.toast-close {
		flex-shrink: 0;
		background: transparent;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 1rem;
		line-height: 1;
		padding: 0;
		border-radius: 3px;
		width: 18px;
		height: 18px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.toast-close:hover { color: var(--text); background: rgba(255,255,255,0.1); }

	@keyframes slideIn {
		from { transform: translateX(110%); opacity: 0; }
		to   { transform: translateX(0);    opacity: 1; }
	}
</style>
