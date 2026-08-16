<script lang="ts">
	import { execute, tabComplete } from './shell.js';
	import type { AppContext } from '$lib/os/app-registry.js';
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { collapseTilde } from '$lib/vfs/path-utils.js';
	import type { OutputLine } from './types.js';
	import { lessonProgress } from '$lib/apps/lessons/store.svelte.js';
	import { appSettings } from '$lib/os/settings.svelte.js';

	let { ctx }: { ctx: AppContext } = $props();

	const HOME = '/home/student';
	const HISTORY_KEY = 'linux-sim-term-history';
	const MAX_HISTORY = 200;

	// ── State ────────────────────────────────────────────────────────────────
	let lines = $state<OutputLine[]>([
		{ text: 'Linux Simulator — type <span class="cmd-hint">help</span> to get started.', html: true, class: 'info' },
		{ text: '' }
	]);
	let inputValue = $state('');
	let cwd = $state(HOME);
	let historyLog = $state<string[]>(loadHistory());
	let historyIndex = $state(-1);
	let draftInput = $state('');

	let outputEl = $state<HTMLElement | null>(null);
	let inputEl = $state<HTMLInputElement | null>(null);

	// ── Derived ──────────────────────────────────────────────────────────────
	const promptCwd = $derived(collapseTilde(cwd, HOME));
	const promptText = $derived(`student@linux-sim:${promptCwd}$ `);

	// ── Persistence ──────────────────────────────────────────────────────────
	function loadHistory(): string[] {
		try {
			return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
		} catch {
			return [];
		}
	}

	function saveHistory(h: string[]) {
		try {
			localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, MAX_HISTORY)));
		} catch { /* ignore */ }
	}

	// ── Auto-scroll ──────────────────────────────────────────────────────────
	$effect(() => {
		// Track lines length to trigger scroll
		void lines.length;
		requestAnimationFrame(() => {
			if (outputEl) outputEl.scrollTop = outputEl.scrollHeight;
		});
	});

	// ── Keyboard handler ─────────────────────────────────────────────────────
	function handleKeydown(e: KeyboardEvent) {
		switch (e.key) {
			case 'Enter':
				e.preventDefault();
				runCommand();
				break;

			case 'ArrowUp':
				e.preventDefault();
				if (historyIndex === -1) draftInput = inputValue;
				historyIndex = Math.min(historyIndex + 1, historyLog.length - 1);
				if (historyIndex >= 0) inputValue = historyLog[historyIndex];
				break;

			case 'ArrowDown':
				e.preventDefault();
				historyIndex = Math.max(historyIndex - 1, -1);
				inputValue = historyIndex === -1 ? draftInput : historyLog[historyIndex];
				break;

			case 'Tab':
				e.preventDefault();
				doTabComplete();
				break;

			case 'c':
				if (e.ctrlKey) {
					e.preventDefault();
					lines.push({ text: promptText + inputValue }, { text: '^C', class: 'error' });
					inputValue = '';
					historyIndex = -1;
				}
				break;

			case 'l':
				if (e.ctrlKey) {
					e.preventDefault();
					lines = [];
				}
				break;
		}
	}

	function runCommand() {
		const input = inputValue.trim();
		// Echo the command
		lines.push({ text: promptText + inputValue });
		inputValue = '';
		historyIndex = -1;
		draftInput = '';

		if (!input) return;

		// Save to history
		if (historyLog[0] !== input) {
			historyLog = [input, ...historyLog.slice(0, MAX_HISTORY - 1)];
			saveHistory(historyLog);
		}

		// Record for lesson validation
		lessonProgress.recordCommand(input);

		const cmdCtx = {
			fs: ctx.fs,
			permCtx: ctx.permCtx,
			cwd,
			setCwd: (p: string) => { cwd = p; },
			env: { HOME, USER: ctx.user, TERM: 'xterm-256color' },
			history: historyLog,
			openApp: (appId: string, opts?: { file?: string }) => {
				if (opts?.file) {
					wm.open(appId, { title: opts.file.split('/').pop(), file: opts.file });
				} else {
					wm.open(appId);
				}
			}
		};

		const result = execute(input, cmdCtx);

		if (result.clear) {
			lines = [];
		} else {
			lines.push(...result.output);
		}
	}

	function doTabComplete() {
		const pos = inputEl?.selectionStart ?? inputValue.length;
		const cmdCtx = {
			fs: ctx.fs,
			permCtx: ctx.permCtx,
			cwd,
			setCwd: (p: string) => { cwd = p; },
			env: { HOME, USER: ctx.user },
			history: historyLog,
			openApp: () => {}
		};
		const { completions, prefix } = tabComplete(inputValue, pos, cmdCtx);
		if (completions.length === 1) {
			inputValue = inputValue.slice(0, pos - prefix.length) + completions[0];
		} else if (completions.length > 1) {
			// Show completions as output
			lines.push({ text: completions.join('  '), class: 'info' });
			// Fill longest common prefix
			const lcp = longestCommonPrefix(completions);
			if (lcp.length > prefix.length) {
				inputValue = inputValue.slice(0, pos - prefix.length) + lcp;
			}
		}
	}

	function longestCommonPrefix(strs: string[]): string {
		if (!strs.length) return '';
		let prefix = strs[0];
		for (const s of strs.slice(1)) {
			while (!s.startsWith(prefix)) prefix = prefix.slice(0, -1);
		}
		return prefix;
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="terminal" onclick={() => inputEl?.focus()}>
	<div class="term-output" bind:this={outputEl} aria-live="polite" aria-label="Terminal output">
		{#each lines as line, i (i)}
			{#if line.class !== 'tip' || appSettings.showTips}
				{#if line.html}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div class="tline {line.class ?? ''}">{@html line.text}</div>
				{:else}
					<div class="tline {line.class ?? ''}">{line.text}</div>
				{/if}
			{/if}
		{/each}
	</div>

	<div class="term-input-row">
		<span class="prompt" aria-hidden="true">
			<span class="p-user">student</span><span class="p-at">@</span><span class="p-host">linux-sim</span><span class="p-colon">:</span><span class="p-path">{promptCwd}</span><span class="p-dollar">$&nbsp;</span>
		</span>
		<input
			bind:this={inputEl}
			bind:value={inputValue}
			onkeydown={handleKeydown}
			class="term-input"
			type="text"
			autocomplete="off"
			autocorrect="off"
			autocapitalize="off"
			spellcheck={false}
			aria-label="Terminal input"
		/>
	</div>
</div>

<style>
	.terminal {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--term-bg);
		font-family: var(--font-mono);
		font-size: 0.82rem;
		line-height: 1.5;
		color: var(--term-text);
		cursor: text;
		overflow: hidden;
	}

	.term-output {
		flex: 1;
		overflow-y: auto;
		padding: 8px 12px 4px;
		word-break: break-all;
	}

	.tline {
		white-space: pre-wrap;
		min-height: 1.5em;
	}
	.tline.error { color: var(--term-error); }
	.tline.success { color: var(--term-success); }
	.tline.info { color: var(--term-info); }
	.tline.tip { color: var(--term-tip); font-style: italic; }

	/* ls colors injected as HTML */
	:global(.ls-dir) { color: var(--term-dir); font-weight: 600; }
	:global(.ls-exec) { color: var(--term-success); }
	:global(.help-cat) { color: var(--term-info); font-weight: 600; }
	:global(.cmd-hint) { color: var(--accent); }

	.term-input-row {
		display: flex;
		align-items: center;
		padding: 4px 12px 8px;
		flex-shrink: 0;
	}

	.prompt { white-space: pre; flex-shrink: 0; }
	.p-user { color: var(--term-user); font-weight: 600; }
	.p-at, .p-colon { color: var(--term-text); }
	.p-host { color: var(--term-host); }
	.p-path { color: var(--term-path); }
	.p-dollar { color: var(--term-text); }

	.term-input {
		flex: 1;
		background: transparent;
		border: none;
		outline: none;
		color: var(--term-text);
		font-family: var(--font-mono);
		font-size: inherit;
		line-height: inherit;
		padding: 0;
		caret-color: var(--term-text);
		min-width: 0;
	}

	/* Scrollbar styling */
	.term-output::-webkit-scrollbar { width: 6px; }
	.term-output::-webkit-scrollbar-track { background: transparent; }
	.term-output::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
</style>
