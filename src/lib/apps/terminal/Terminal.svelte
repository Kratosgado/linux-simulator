<script lang="ts">
	import { execute, tabComplete } from './shell.js';
	import type { AppContext } from '$lib/os/app-registry.js';
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { collapseTilde } from '$lib/vfs/path-utils.js';
	import type { OutputLine } from './types.js';
	import { lessonProgress } from '$lib/apps/lessons/store.svelte.js';
	import { appSettings } from '$lib/os/settings.svelte.js';

	let { ctx, winId }: { ctx: AppContext; winId?: string } = $props();

	const HOME = '/home/student';
	const HISTORY_KEY = 'linux-sim-term-history';
	const MAX_HISTORY = 200;
	const PAGER_PAGE_SIZE = 20;

	// ── Tab structure ────────────────────────────────────────────────────────
	interface TermTab {
		id: string;
		cwd: string;
		lines: OutputLine[];
		inputValue: string;
		historyLog: string[];
		historyIndex: number;
		draftInput: string;
		env: Record<string, string>;
		pager: { lines: string[]; page: number } | null;
	}

	let tabCounter = 0;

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

	function createTab(): TermTab {
		return {
			id: `t${++tabCounter}`,
			cwd: HOME,
			lines: [
				{ text: 'Linux Simulator — type <span class="cmd-hint">help</span> to get started.', html: true, class: 'info' },
				{ text: '' }
			],
			inputValue: '',
			historyLog: loadHistory(),
			historyIndex: -1,
			draftInput: '',
			env: { HOME, USER: ctx.user, TERM: 'xterm-256color' },
			pager: null
		};
	}

	let tabs = $state<TermTab[]>([createTab()]);
	let activeTabId = $state(tabs[0].id);

	const activeTab = $derived(tabs.find((t) => t.id === activeTabId)!);

	// ── Per-tab computed ─────────────────────────────────────────────────────
	const promptCwd = $derived(collapseTilde(activeTab.cwd, HOME));
	const promptText = $derived(`student@linux-sim:${promptCwd}$ `);

	// ── DOM refs ─────────────────────────────────────────────────────────────
	let outputEl = $state<HTMLElement | null>(null);
	let inputEl = $state<HTMLInputElement | null>(null);

	// ── Context menu ─────────────────────────────────────────────────────────
	let ctxMenu = $state<{ x: number; y: number } | null>(null);

	// ── Auto-scroll ──────────────────────────────────────────────────────────
	$effect(() => {
		void activeTab.lines.length;
		void activeTab.pager;
		requestAnimationFrame(() => {
			if (outputEl) outputEl.scrollTop = outputEl.scrollHeight;
		});
	});

	// Close context menu on click elsewhere
	$effect(() => {
		if (!ctxMenu) return;
		const handler = () => { ctxMenu = null; };
		document.addEventListener('click', handler, { once: true });
		return () => document.removeEventListener('click', handler);
	});

	// ── Tab management ───────────────────────────────────────────────────────
	function addTab() {
		const tab = createTab();
		tabs.push(tab);
		activeTabId = tab.id;
		requestAnimationFrame(() => inputEl?.focus());
	}

	function closeTab(id: string) {
		if (tabs.length === 1) return;
		const idx = tabs.findIndex((t) => t.id === id);
		tabs = tabs.filter((t) => t.id !== id);
		if (activeTabId === id) {
			activeTabId = tabs[Math.max(0, idx - 1)].id;
		}
		requestAnimationFrame(() => inputEl?.focus());
	}

	function switchTab(id: string) {
		activeTabId = id;
		requestAnimationFrame(() => inputEl?.focus());
	}

	// ── Pager helpers ────────────────────────────────────────────────────────
	function pagerLines(): OutputLine[] {
		const p = activeTab.pager;
		if (!p) return [];
		const start = p.page * PAGER_PAGE_SIZE;
		const slice = p.lines.slice(start, start + PAGER_PAGE_SIZE);
		const out: OutputLine[] = slice.map((t) => ({ text: t }));
		const hasMore = start + PAGER_PAGE_SIZE < p.lines.length;
		if (hasMore) {
			out.push({ text: `--More-- (${Math.round(((start + PAGER_PAGE_SIZE) / p.lines.length) * 100)}%) — Space=next page, q=quit`, class: 'info' });
		} else {
			out.push({ text: '(END) — press q to quit', class: 'info' });
		}
		return out;
	}

	function handlePagerKey(e: KeyboardEvent) {
		const p = activeTab.pager;
		if (!p) return false;
		if (e.key === 'q' || e.key === 'Q') {
			e.preventDefault();
			activeTab.pager = null;
			return true;
		}
		if (e.key === ' ' || e.key === 'PageDown' || e.key === 'ArrowDown') {
			e.preventDefault();
			const maxPage = Math.ceil(p.lines.length / PAGER_PAGE_SIZE) - 1;
			if (p.page < maxPage) {
				p.page++;
			} else {
				activeTab.pager = null;
			}
			return true;
		}
		if (e.key === 'PageUp' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (p.page > 0) p.page--;
			return true;
		}
		return true;
	}

	// ── Keyboard handler ─────────────────────────────────────────────────────
	function handleKeydown(e: KeyboardEvent) {
		if (activeTab.pager) {
			handlePagerKey(e);
			return;
		}

		switch (e.key) {
			case 'Enter':
				e.preventDefault();
				runCommand();
				break;

			case 'ArrowUp':
				e.preventDefault();
				if (activeTab.historyIndex === -1) activeTab.draftInput = activeTab.inputValue;
				activeTab.historyIndex = Math.min(activeTab.historyIndex + 1, activeTab.historyLog.length - 1);
				if (activeTab.historyIndex >= 0) activeTab.inputValue = activeTab.historyLog[activeTab.historyIndex];
				break;

			case 'ArrowDown':
				e.preventDefault();
				activeTab.historyIndex = Math.max(activeTab.historyIndex - 1, -1);
				activeTab.inputValue = activeTab.historyIndex === -1 ? activeTab.draftInput : activeTab.historyLog[activeTab.historyIndex];
				break;

			case 'Tab':
				e.preventDefault();
				doTabComplete();
				break;

			case 'c':
				if (e.ctrlKey) {
					e.preventDefault();
					activeTab.lines.push({ text: promptText + activeTab.inputValue }, { text: '^C', class: 'error' });
					activeTab.inputValue = '';
					activeTab.historyIndex = -1;
				}
				break;

			case 'l':
				if (e.ctrlKey) {
					e.preventDefault();
					activeTab.lines = [];
				}
				break;

			case 't':
				if (e.ctrlKey) {
					e.preventDefault();
					addTab();
				}
				break;

			case 'w':
				if (e.ctrlKey) {
					e.preventDefault();
					closeTab(activeTabId);
				}
				break;
		}
	}

	function makeCmdCtx() {
		return {
			fs: ctx.fs,
			permCtx: ctx.permCtx,
			cwd: activeTab.cwd,
			setCwd: (p: string) => { activeTab.cwd = p; },
			env: activeTab.env,
			history: activeTab.historyLog,
			openApp: (appId: string, opts?: { file?: string }) => {
				if (opts?.file) {
					wm.open(appId, { title: opts.file.split('/').pop(), file: opts.file });
				} else {
					wm.open(appId);
				}
			}
		};
	}

	function runCommand() {
		const input = activeTab.inputValue.trim();
		activeTab.lines.push({ text: promptText + activeTab.inputValue });
		activeTab.inputValue = '';
		activeTab.historyIndex = -1;
		activeTab.draftInput = '';

		if (!input) return;

		if (activeTab.historyLog[0] !== input) {
			activeTab.historyLog = [input, ...activeTab.historyLog.slice(0, MAX_HISTORY - 1)];
			saveHistory(activeTab.historyLog);
		}

		lessonProgress.recordCommand(input);

		// Handle VAR=value assignment before execute
		if (/^export\s+\w+=/.test(input)) {
			const match = input.match(/^export\s+(\w+)=(.*)$/);
			if (match) {
				activeTab.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
				return;
			}
		}
		if (/^\w+=/.test(input) && !input.includes(' ')) {
			const eq = input.indexOf('=');
			activeTab.env[input.slice(0, eq)] = input.slice(eq + 1).replace(/^["']|["']$/g, '');
			return;
		}

		const result = execute(input, makeCmdCtx());

		if (result.close) {
			if (winId) wm.close(winId);
			return;
		}

		if (result.clear) {
			activeTab.lines = [];
		} else if (result.pager) {
			activeTab.pager = { lines: result.pager, page: 0 };
		} else if (result.openNewTab) {
			const tab = createTab();
			tab.lines = [
				{ text: result.openNewTab.message, class: 'info' },
				{ text: '' }
			];
			tabs.push(tab);
			activeTabId = tab.id;
		} else {
			activeTab.lines.push(...result.output);
		}
	}

	function doTabComplete() {
		const pos = inputEl?.selectionStart ?? activeTab.inputValue.length;
		const { completions, prefix } = tabComplete(activeTab.inputValue, pos, makeCmdCtx());
		if (completions.length === 1) {
			activeTab.inputValue = activeTab.inputValue.slice(0, pos - prefix.length) + completions[0];
		} else if (completions.length > 1) {
			activeTab.lines.push({ text: completions.join('  '), class: 'info' });
			const lcp = longestCommonPrefix(completions);
			if (lcp.length > prefix.length) {
				activeTab.inputValue = activeTab.inputValue.slice(0, pos - prefix.length) + lcp;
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

	// ── Context menu actions ──────────────────────────────────────────────────
	function onContextMenu(e: MouseEvent) {
		e.preventDefault();
		ctxMenu = { x: e.clientX, y: e.clientY };
	}

	async function copySelection() {
		const sel = window.getSelection()?.toString() ?? '';
		if (sel) await navigator.clipboard.writeText(sel).catch(() => {});
		ctxMenu = null;
	}

	async function pasteClipboard() {
		try {
			const text = await navigator.clipboard.readText();
			activeTab.inputValue += text;
		} catch { /* clipboard access denied */ }
		ctxMenu = null;
		inputEl?.focus();
	}

	function clearTerminal() {
		activeTab.lines = [];
		activeTab.pager = null;
		ctxMenu = null;
	}

	function selectAll() {
		if (outputEl) {
			const range = document.createRange();
			range.selectNodeContents(outputEl);
			const sel = window.getSelection();
			sel?.removeAllRanges();
			sel?.addRange(range);
		}
		ctxMenu = null;
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="terminal" onclick={() => inputEl?.focus()} oncontextmenu={onContextMenu}>
	<!-- Tab bar -->
	<div class="tab-bar">
		{#each tabs as tab, tabIdx (tab.id)}
			<div
				class="tab-btn {tab.id === activeTabId ? 'active' : ''}"
				role="tab"
				tabindex="0"
				aria-selected={tab.id === activeTabId}
				onclick={(e) => { e.stopPropagation(); switchTab(tab.id); }}
				onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') switchTab(tab.id); }}
			>
				<span>Terminal {tabIdx + 1}</span>
				{#if tabs.length > 1}
					<button
						class="tab-close"
						onclick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
						aria-label="Close tab"
					>×</button>
				{/if}
			</div>
		{/each}
		<button class="new-tab-btn" onclick={(e) => { e.stopPropagation(); addTab(); }} aria-label="New tab" title="New tab (Ctrl+T)">+</button>
	</div>

	<!-- Output + inline input -->
	<div class="term-output" bind:this={outputEl} aria-live="polite" aria-label="Terminal output">
		{#if activeTab.pager}
			{#each pagerLines() as line, i (i)}
				{#if line.html}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div class="tline {line.class ?? ''}">{@html line.text}</div>
				{:else}
					<div class="tline {line.class ?? ''}">{line.text}</div>
				{/if}
			{/each}
		{:else}
			{#each activeTab.lines as line, i (i)}
				{#if line.class !== 'tip' || appSettings.showTips}
					{#if line.html}
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						<div class="tline {line.class ?? ''}">{@html line.text}</div>
					{:else}
						<div class="tline {line.class ?? ''}">{line.text}</div>
					{/if}
				{/if}
			{/each}
		{/if}

		<!-- Inline input row -->
		{#if !activeTab.pager}
			<div class="term-input-row">
				<span class="prompt" aria-hidden="true">
					<span class="p-user">student</span><span class="p-at">@</span><span class="p-host">linux-sim</span><span class="p-colon">:</span><span class="p-path">{promptCwd}</span><span class="p-dollar">$&nbsp;</span>
				</span>
				<input
					bind:this={inputEl}
					bind:value={activeTab.inputValue}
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
		{:else}
			<div class="pager-hint">
				<input
					bind:this={inputEl}
					onkeydown={handleKeydown}
					class="pager-input"
					type="text"
					readonly
					aria-label="Pager input — press Space, ArrowDown, or q"
				/>
			</div>
		{/if}
	</div>

	<!-- Context menu -->
	{#if ctxMenu}
		<div class="term-ctx-menu" style="left:{ctxMenu.x}px;top:{ctxMenu.y}px">
			<button onclick={copySelection}>Copy</button>
			<button onclick={pasteClipboard}>Paste</button>
			<hr />
			<button onclick={clearTerminal}>Clear</button>
			<button onclick={selectAll}>Select All</button>
		</div>
	{/if}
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
		position: relative;
	}

	/* ── Tab bar ───────────────────────────────────────────────────────── */
	.tab-bar {
		display: flex;
		align-items: center;
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		overflow-x: auto;
		flex-shrink: 0;
		height: 30px;
	}

	.tab-btn {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 0 12px;
		height: 100%;
		border: none;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 0.72rem;
		font-family: var(--font-mono);
		border-right: 1px solid var(--border);
		white-space: nowrap;
		transition: background 0.1s;
	}

	.tab-btn.active {
		background: var(--term-bg);
		color: var(--term-text);
	}

	.tab-btn:hover:not(.active) {
		background: var(--surface3);
	}

	.tab-close {
		opacity: 0.5;
		line-height: 1;
		background: transparent;
		border: none;
		color: inherit;
		cursor: pointer;
		font-size: 0.9rem;
		padding: 0 2px;
		font-family: inherit;
	}

	.tab-close:hover {
		opacity: 1;
		color: var(--term-error, #f7768e);
	}

	.new-tab-btn {
		padding: 0 10px;
		height: 100%;
		border: none;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 1rem;
		transition: background 0.1s;
	}

	.new-tab-btn:hover {
		background: var(--surface3);
	}

	/* ── Output area ───────────────────────────────────────────────────── */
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

	.tline.error   { color: var(--term-error); }
	.tline.success { color: var(--term-success); }
	.tline.info    { color: var(--term-info); }
	.tline.tip     { color: var(--term-tip); font-style: italic; }

	/* ls colors injected as HTML */
	:global(.ls-dir)   { color: var(--term-dir); font-weight: 600; }
	:global(.ls-exec)  { color: var(--term-success); }
	:global(.help-cat) { color: var(--term-info); font-weight: 600; }
	:global(.cmd-hint) { color: var(--accent); }

	/* ── Inline input row ──────────────────────────────────────────────── */
	.term-input-row {
		display: flex;
		align-items: center;
    border: none;
		padding: 2px 0 6px;
	}

	.prompt { white-space: pre; flex-shrink: 0; }
	.p-user   { color: var(--term-user); font-weight: 600; }
	.p-at, .p-colon { color: var(--term-text); }
	.p-host   { color: var(--term-host); }
	.p-path   { color: var(--term-path); }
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
	.term-input:focus-visible {
		outline: none;
	}

	/* ── Pager ─────────────────────────────────────────────────────────── */
	.pager-hint {
		padding: 2px 0 6px;
	}

	.pager-input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
		width: 1px;
		height: 1px;
	}

	/* ── Context menu ──────────────────────────────────────────────────── */
	.term-ctx-menu {
		position: fixed;
		z-index: 9999;
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 4px;
		min-width: 120px;
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
	}

	.term-ctx-menu button {
		display: block;
		width: 100%;
		text-align: left;
		padding: 5px 10px;
		border: none;
		background: transparent;
		color: var(--text);
		border-radius: 4px;
		cursor: pointer;
		font-size: 0.78rem;
		font-family: var(--font-ui, system-ui);
	}

	.term-ctx-menu button:hover {
		background: var(--surface3);
	}

	.term-ctx-menu hr {
		border: none;
		border-top: 1px solid var(--border);
		margin: 3px 0;
	}

	/* ── Scrollbar ─────────────────────────────────────────────────────── */
	.term-output::-webkit-scrollbar { width: 6px; }
	.term-output::-webkit-scrollbar-track { background: transparent; }
	.term-output::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }

	.tab-bar::-webkit-scrollbar { height: 3px; }
	.tab-bar::-webkit-scrollbar-thumb { background: var(--border); }
</style>
