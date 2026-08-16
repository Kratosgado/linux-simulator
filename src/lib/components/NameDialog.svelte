<script lang="ts">
	let {
		title,
		placeholder = 'Name',
		onconfirm,
		oncancel,
	}: {
		title: string;
		placeholder?: string;
		onconfirm: (name: string) => void;
		oncancel: () => void;
	} = $props();

	let value = $state('');

	function commit() {
		const name = value.trim();
		if (!name) { oncancel(); return; }
		onconfirm(name);
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="modal-overlay"
	onclick={(e) => { if (e.target === e.currentTarget) oncancel(); }}
	onkeydown={(e) => { if (e.key === 'Escape') oncancel(); }}
>
	<div class="modal-card" role="dialog" aria-modal="true" aria-label={title}>
		<h3 class="modal-title">{title}</h3>
		<!-- svelte-ignore a11y_autofocus -->
		<input
			class="modal-input"
			type="text"
			{placeholder}
			bind:value
			onkeydown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') oncancel(); }}
			autofocus
		/>
		<div class="modal-actions">
			<button class="modal-btn" onclick={commit}>OK</button>
			<button class="modal-btn modal-cancel" onclick={oncancel}>Cancel</button>
		</div>
	</div>
</div>

<style>
	.modal-overlay {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.4);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
	}
	.modal-card {
		background: var(--surface2);
		border-radius: 8px;
		padding: 20px;
		min-width: 280px;
		display: flex;
		flex-direction: column;
		gap: 12px;
		border: 1px solid var(--border);
	}
	.modal-title {
		font-size: 0.9rem;
		font-weight: 600;
		margin: 0;
		color: var(--text);
	}
	.modal-input {
		background: var(--surface3);
		border: 1px solid var(--border);
		color: var(--text);
		border-radius: 4px;
		padding: 6px 10px;
		font-size: 0.82rem;
		outline: none;
		width: 100%;
		box-sizing: border-box;
	}
	.modal-input:focus { border-color: var(--accent); }
	.modal-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
	.modal-btn {
		padding: 5px 16px;
		border-radius: 4px;
		border: 1px solid var(--border);
		background: var(--accent);
		color: #fff;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.modal-btn:hover { opacity: 0.85; }
	.modal-cancel {
		background: var(--surface3);
		color: var(--text);
	}
</style>
