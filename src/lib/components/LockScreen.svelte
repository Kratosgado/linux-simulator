<script lang="ts">
	import { sessionStore } from '$lib/os/session.svelte.js';

	let now = $state(new Date());
	$effect(() => {
		const id = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(id);
	});

	const lockTime = $derived(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
	const lockDate = $derived(now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }));

	function handleKey(e: KeyboardEvent) {
		if (e.key === 'Enter') sessionStore.unlock();
	}
</script>

{#if sessionStore.locked}
<div class="lock-screen" role="dialog" aria-modal="true" aria-label="Lock screen">
	<div class="lock-bg"></div>
	<div class="lock-content">
		<div class="lock-clock">{lockTime}</div>
		<div class="lock-date">{lockDate}</div>
		<div class="lock-user">
			<div class="lock-avatar" aria-hidden="true">
				<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
					<circle cx="20" cy="20" r="20" fill="rgba(255,255,255,0.15)"/>
					<circle cx="20" cy="16" r="6" fill="rgba(255,255,255,0.7)"/>
					<path d="M8 34c0-6.627 5.373-10 12-10s12 3.373 12 10" fill="rgba(255,255,255,0.7)"/>
				</svg>
			</div>
			<div class="lock-username">student</div>
		</div>
		<div class="lock-form">
			<input
				type="password"
				placeholder="Password"
				bind:value={sessionStore.lockInput}
				onkeydown={handleKey}
				class="lock-input"
				aria-label="Password"
				autocomplete="current-password"
			/>
			{#if sessionStore.lockError}
				<div class="lock-error" role="alert">Incorrect password</div>
			{/if}
			<button class="lock-unlock-btn" onclick={() => sessionStore.unlock()}>Unlock</button>
		</div>
		<div class="lock-hint">Hint: student</div>
	</div>
</div>
{/if}

<style>
	.lock-screen {
		position: fixed;
		inset: 0;
		z-index: 99999;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
	}

	.lock-bg {
		position: absolute;
		inset: 0;
		background: linear-gradient(135deg, #0d1117 0%, #1a1f2e 40%, #0f1923 100%);
		backdrop-filter: blur(20px);
	}

	.lock-content {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
	}

	.lock-clock {
		font-size: 5rem;
		font-weight: 200;
		color: rgba(255, 255, 255, 0.95);
		letter-spacing: -2px;
		line-height: 1;
		text-shadow: 0 2px 24px rgba(0, 0, 0, 0.5);
	}

	.lock-date {
		font-size: 1.1rem;
		font-weight: 400;
		color: rgba(255, 255, 255, 0.75);
		letter-spacing: 0.02em;
		margin-bottom: 8px;
	}

	.lock-user {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
	}

	.lock-avatar {
		width: 72px;
		height: 72px;
		border-radius: 50%;
		overflow: hidden;
		border: 2px solid rgba(255, 255, 255, 0.25);
	}
	.lock-avatar svg {
		width: 100%;
		height: 100%;
	}

	.lock-username {
		font-size: 1rem;
		font-weight: 500;
		color: rgba(255, 255, 255, 0.9);
		letter-spacing: 0.04em;
	}

	.lock-form {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		width: 240px;
	}

	.lock-input {
		width: 100%;
		padding: 10px 14px;
		border-radius: 24px;
		border: 1px solid rgba(255, 255, 255, 0.25);
		background: rgba(255, 255, 255, 0.1);
		color: #fff;
		font-size: 0.9rem;
		text-align: center;
		outline: none;
		backdrop-filter: blur(8px);
		transition: border-color 0.15s, background 0.15s;
		box-sizing: border-box;
	}
	.lock-input::placeholder { color: rgba(255, 255, 255, 0.45); }
	.lock-input:focus {
		border-color: rgba(255, 255, 255, 0.55);
		background: rgba(255, 255, 255, 0.15);
	}

	.lock-error {
		font-size: 0.78rem;
		color: #ff6b6b;
		text-align: center;
	}

	.lock-unlock-btn {
		width: 100%;
		padding: 9px 0;
		border-radius: 24px;
		border: none;
		background: rgba(255, 255, 255, 0.18);
		color: #fff;
		font-size: 0.88rem;
		font-weight: 500;
		cursor: pointer;
		transition: background 0.15s;
	}
	.lock-unlock-btn:hover { background: rgba(255, 255, 255, 0.28); }

	.lock-hint {
		font-size: 0.7rem;
		color: rgba(255, 255, 255, 0.3);
		margin-top: 4px;
	}
</style>
