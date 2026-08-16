<script lang="ts">
	let { title = 'Coming Soon' }: { title?: string } = $props();
</script>

<div class="placeholder">
	<div class="ph-icon" aria-hidden="true">
		<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48">
			<circle cx="24" cy="24" r="20"/>
			<path d="M24 16v9"/>
			<circle cx="24" cy="32" r="1.5" fill="currentColor"/>
		</svg>
	</div>
	<p class="ph-title">{title}</p>
	<p class="ph-sub">This app will be available in a future milestone.</p>
</div>

<style>
	.placeholder {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		gap: 12px;
		color: var(--text-muted);
		padding: 24px;
		text-align: center;
	}
	.ph-icon { opacity: 0.4; }
	.ph-title { font-size: 1rem; font-weight: 600; color: var(--text); margin: 0; }
	.ph-sub { font-size: 0.8rem; margin: 0; }
</style>
