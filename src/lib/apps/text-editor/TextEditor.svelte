<script lang="ts">
	import type { AppContext } from '$lib/os/app-registry.js';
	import { wm } from '$lib/os/window-manager.svelte.js';

	let {
		ctx,
		file = null,
		winId = null
	}: { ctx: AppContext; file?: string | null; winId?: string | null } = $props();

	// ── Tab state ──────────────────────────────────────────────────────────────
	interface EditorTab {
		id: string;
		filePath: string | null;
		content: string;
		savedContent: string;
	}

	let tabCounter = 0;

	function createTab(): EditorTab {
		return { id: String(tabCounter++), filePath: null, content: '', savedContent: '' };
	}

	const initialTab = createTab();
	let tabs = $state<EditorTab[]>([initialTab]);
	let activeTabId = $state(initialTab.id);

	const activeTab = $derived(tabs.find((t) => t.id === activeTabId) ?? tabs[0]);

	function activeUpdate(patch: Partial<EditorTab>) {
		tabs = tabs.map((t) => (t.id === activeTabId ? { ...t, ...patch } : t));
	}

	function patchTab(id: string, patch: Partial<EditorTab>) {
		tabs = tabs.map((t) => (t.id === id ? { ...t, ...patch } : t));
	}

	function loadFileIntoTab(id: string, filePath: string) {
		let content = '';
		try {
			content = ctx.fs.readFile(filePath, ctx.permCtx);
		} catch {
			content = '';
		}
		patchTab(id, { filePath, content, savedContent: content });
	}

	function newTab() {
		const tab = createTab();
		tabs = [...tabs, tab];
		activeTabId = tab.id;
	}

	let closingTabId = $state<string | null>(null);

	function requestCloseTab(id: string) {
		const tab = tabs.find((t) => t.id === id);
		if (!tab) return;
		if (tab.content !== tab.savedContent) {
			closingTabId = id;
		} else {
			removeTab(id);
		}
	}

	function forceCloseTab(id: string) {
		closingTabId = null;
		removeTab(id);
	}

	function removeTab(id: string) {
		if (tabs.length === 1) {
			const blank = createTab();
			tabs = [blank];
			activeTabId = blank.id;
			return;
		}
		const idx = tabs.findIndex((t) => t.id === id);
		const next = tabs[idx + 1] ?? tabs[idx - 1];
		tabs = tabs.filter((t) => t.id !== id);
		if (activeTabId === id) activeTabId = next.id;
	}

	// ── File prop watcher ──────────────────────────────────────────────────────
	$effect(() => {
		if (file && (!activeTab || activeTab.filePath !== file)) {
			const existing = tabs.find((t) => t.filePath === file);
			if (existing) {
				activeTabId = existing.id;
			} else if (activeTab && !activeTab.filePath && !activeTab.content) {
				loadFileIntoTab(activeTabId, file);
			} else {
				const tab = createTab();
				tabs = [...tabs, tab];
				activeTabId = tab.id;
				loadFileIntoTab(tab.id, file);
			}
		}
	});

	// ── Window title ───────────────────────────────────────────────────────────
	$effect(() => {
		if (!winId) return;
		const win = wm.windows.find((w) => w.id === winId);
		if (!win) return;
		const tab = activeTab;
		const name = tab.filePath ? (tab.filePath.split('/').pop() ?? 'Untitled') : 'Untitled';
		const dirty = tab.content !== tab.savedContent;
		win.title = (dirty ? '● ' : '') + name;
	});

	// ── Derived helpers ────────────────────────────────────────────────────────
	const isDirty = $derived(activeTab.content !== activeTab.savedContent);
	const wordCount = $derived(
		activeTab.content.trim() ? activeTab.content.trim().split(/\s+/).length : 0
	);
	const lineCount = $derived(activeTab.content.split('\n').length);

	function tabLabel(tab: EditorTab) {
		return tab.filePath ? (tab.filePath.split('/').pop() ?? 'Untitled') : 'Untitled';
	}

	function tabDirty(tab: EditorTab) {
		return tab.content !== tab.savedContent;
	}

	// ── Language detection & syntax highlighting ───────────────────────────────
	const fileTypeMap: Record<string, { label: string; color: string; lang: string }> = {
		sh:   { label: 'Shell Script', color: '#9ece6a', lang: 'sh' },
		bash: { label: 'Shell Script', color: '#9ece6a', lang: 'sh' },
		json: { label: 'JSON',         color: '#e0af68', lang: 'json' },
		md:   { label: 'Markdown',     color: '#7aa2f7', lang: 'md' },
		conf: { label: 'Config',       color: '#bb9af7', lang: 'conf' },
		cfg:  { label: 'Config',       color: '#bb9af7', lang: 'conf' },
		ini:  { label: 'Config',       color: '#bb9af7', lang: 'conf' },
		txt:  { label: 'Plain Text',   color: '#a9b1d6', lang: 'text' }
	};

	const fileType = $derived(() => {
		const fp = activeTab.filePath;
		if (!fp) return null;
		const ext = fp.split('.').pop()?.toLowerCase() ?? '';
		return fileTypeMap[ext] ?? null;
	});

	const lang = $derived(() => fileType()?.lang ?? 'text');

	function escapeHtml(s: string): string {
		return s
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	function highlight(content: string, language: string): string {
		const escaped = escapeHtml(content);
		if (language === 'sh') return highlightSh(escaped);
		if (language === 'json') return highlightJson(escaped);
		if (language === 'md') return highlightMd(escaped);
		if (language === 'conf') return highlightConf(escaped);
		return escaped;
	}

	function highlightSh(src: string): string {
		return src
			.replace(/(#!\/.*)/g, '<span class="tok-comment">$1</span>')
			.replace(/(#(?!!\/)[^\n]*)/g, '<span class="tok-comment">$1</span>')
			.replace(/\b(if|fi|then|else|elif|for|do|done|while|until|case|esac|in|function|return|exit|local|export|source|readonly|declare|unset|shift|break|continue|echo|printf|read|true|false)\b/g, '<span class="tok-keyword">$1</span>')
			.replace(/(\$\{?[A-Za-z_][A-Za-z0-9_]*\}?)/g, '<span class="tok-variable">$1</span>')
			.replace(/(&quot;[^&]*?&quot;|'[^']*?')/g, '<span class="tok-string">$1</span>');
	}

	function highlightJson(src: string): string {
		return src
			.replace(/(&quot;[^&]*?&quot;)\s*:/g, '<span class="tok-key">$1</span>:')
			.replace(/:\s*(&quot;[^&]*?&quot;)/g, ': <span class="tok-string">$1</span>')
			.replace(/\b(true|false|null)\b/g, '<span class="tok-keyword">$1</span>')
			.replace(/\b(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g, '<span class="tok-number">$1</span>');
	}

	function highlightMd(src: string): string {
		return src
			.replace(/^(#{1,6} .+)$/gm, '<span class="tok-heading">$1</span>')
			.replace(/^(&gt; .+)$/gm, '<span class="tok-comment">$1</span>')
			.replace(/\*\*([^*]+)\*\*/g, '<span class="tok-bold">**$1**</span>')
			.replace(/\*([^*]+)\*/g, '<span class="tok-italic">*$1*</span>')
			.replace(/`([^`]+)`/g, '<span class="tok-code">`$1`</span>');
	}

	function highlightConf(src: string): string {
		return src
			.replace(/(#[^\n]*)/g, '<span class="tok-comment">$1</span>')
			.replace(/^(\[[^\]]+\])$/gm, '<span class="tok-section">$1</span>')
			.replace(/^([A-Za-z_][A-Za-z0-9_.-]*)\s*=/gm, '<span class="tok-key">$1</span> =');
	}

	// ── Caret position ─────────────────────────────────────────────────────────
	let textareaEl = $state<HTMLTextAreaElement | null>(null);
	let preEl = $state<HTMLPreElement | null>(null);
	let caretLine = $state(1);
	let caretCol = $state(1);

	function updateCaret() {
		if (!textareaEl) return;
		const pos = textareaEl.selectionStart;
		const before = activeTab.content.slice(0, pos);
		const lines = before.split('\n');
		caretLine = lines.length;
		caretCol = lines[lines.length - 1].length + 1;
	}

	function syncScroll() {
		if (textareaEl && preEl) preEl.scrollTop = textareaEl.scrollTop;
	}

	// ── Find / Replace ─────────────────────────────────────────────────────────
	let findOpen = $state(false);
	let replaceMode = $state(false);
	let findQuery = $state('');
	let replaceStr = $state('');
	let findIdx = $state(0);
	let findInputEl = $state<HTMLInputElement | null>(null);

	const findResults = $derived(() => {
		if (!findQuery) return [] as number[];
		const results: number[] = [];
		const src = activeTab.content;
		const needle = findQuery.toLowerCase();
		let pos = 0;
		while (pos < src.length) {
			const idx = src.toLowerCase().indexOf(needle, pos);
			if (idx === -1) break;
			results.push(idx);
			pos = idx + 1;
		}
		return results;
	});

	$effect(() => {
		const count = findResults().length;
		if (findIdx >= count) findIdx = 0;
	});

	function openFind() {
		findOpen = true;
		replaceMode = false;
		setTimeout(() => findInputEl?.focus(), 0);
	}

	function openReplace() {
		findOpen = true;
		replaceMode = true;
		setTimeout(() => findInputEl?.focus(), 0);
	}

	function closeFind() {
		findOpen = false;
		replaceMode = false;
	}

	function highlightMatch(index: number) {
		const m = findResults();
		if (!m.length || !textareaEl) return;
		const start = m[index];
		textareaEl.setSelectionRange(start, start + findQuery.length);
		textareaEl.focus();
	}

	function findNext() {
		const m = findResults();
		if (!m.length) return;
		findIdx = (findIdx + 1) % m.length;
		highlightMatch(findIdx);
	}

	function findPrev() {
		const m = findResults();
		if (!m.length) return;
		findIdx = (findIdx - 1 + m.length) % m.length;
		highlightMatch(findIdx);
	}

	function replaceOne() {
		const m = findResults();
		if (!m.length || !textareaEl) return;
		const idx = m[findIdx];
		const newContent =
			activeTab.content.slice(0, idx) +
			replaceStr +
			activeTab.content.slice(idx + findQuery.length);
		activeUpdate({ content: newContent });
		setTimeout(() => findNext(), 0);
	}

	function replaceAll() {
		if (!findQuery) return;
		const re = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
		const newContent = activeTab.content.replace(re, replaceStr);
		activeUpdate({ content: newContent });
	}

	// ── Go to line ─────────────────────────────────────────────────────────────
	let gotoOpen = $state(false);
	let gotoLine = $state('');
	let gotoInputEl = $state<HTMLInputElement | null>(null);

	function openGoto() {
		gotoOpen = true;
		setTimeout(() => gotoInputEl?.focus(), 0);
	}

	function closeGoto() {
		gotoOpen = false;
		gotoLine = '';
	}

	function executeGoto() {
		const n = parseInt(gotoLine, 10);
		if (!n || !textareaEl) return;
		const lines = activeTab.content.split('\n');
		const target = Math.max(1, Math.min(n, lines.length));
		const offset = lines.slice(0, target - 1).join('\n').length + (target > 1 ? 1 : 0);
		textareaEl.setSelectionRange(offset, offset);
		textareaEl.focus();
		closeGoto();
	}

	// ── Save / Save As ─────────────────────────────────────────────────────────
	let saveAsOpen = $state(false);
	let saveAsPath = $state('');

	function save() {
		if (!activeTab.filePath) {
			saveAsPath = '/home/student/untitled.txt';
			saveAsOpen = true;
			return;
		}
		try {
			ctx.fs.writeFile(activeTab.filePath, activeTab.content, ctx.permCtx);
			activeUpdate({ savedContent: activeTab.content });
		} catch (e) {
			alert(`Save failed: ${(e as Error).message}`);
		}
	}

	function saveAs() {
		saveAsPath = activeTab.filePath ?? '/home/student/untitled.txt';
		saveAsOpen = true;
	}

	function commitSaveAs() {
		const path = saveAsPath.trim();
		if (!path) return;
		try {
			ctx.fs.writeFile(path, activeTab.content, ctx.permCtx);
			activeUpdate({ filePath: path, savedContent: activeTab.content });
			saveAsOpen = false;
		} catch (e) {
			alert(`Save failed: ${(e as Error).message}`);
		}
	}

	// ── Keyboard ───────────────────────────────────────────────────────────────
	function handleKeydown(e: KeyboardEvent) {
		if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); }
		if (e.ctrlKey && e.key === 'f') { e.preventDefault(); openFind(); }
		if (e.ctrlKey && e.key === 'h') { e.preventDefault(); openReplace(); }
		if (e.ctrlKey && e.key === 'g') { e.preventDefault(); openGoto(); }
		if (e.key === 'Escape') {
			if (findOpen) { e.stopPropagation(); closeFind(); }
			else if (gotoOpen) { e.stopPropagation(); closeGoto(); }
		}
	}

	function handleEditorKey(e: KeyboardEvent) {
		if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); return; }
		if (e.ctrlKey && e.key === 'f') { e.preventDefault(); openFind(); return; }
		if (e.ctrlKey && e.key === 'h') { e.preventDefault(); openReplace(); return; }
		if (e.ctrlKey && e.key === 'g') { e.preventDefault(); openGoto(); return; }
		if (e.key === 'Escape') {
			if (findOpen) { closeFind(); return; }
			if (gotoOpen) { closeGoto(); return; }
		}
		if (e.key === 'Tab') {
			e.preventDefault();
			const ta = textareaEl!;
			const start = ta.selectionStart;
			const end = ta.selectionEnd;
			const newContent = activeTab.content.slice(0, start) + '  ' + activeTab.content.slice(end);
			activeUpdate({ content: newContent });
			requestAnimationFrame(() => {
				ta.selectionStart = ta.selectionEnd = start + 2;
			});
		}
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="editor" role="main" onkeydown={handleKeydown}>

	<!-- Tab bar -->
	<!-- svelte-ignore a11y_interactive_supports_focus -->
	<div class="editor-tabs" role="tablist" aria-label="Editor tabs">
		{#each tabs as tab (tab.id)}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<div
				role="tab"
				aria-selected={tab.id === activeTabId}
				class="editor-tab"
				class:active={tab.id === activeTabId}
				onclick={() => (activeTabId = tab.id)}
				title={tab.filePath ?? 'Untitled'}
				tabindex="0"
				onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') activeTabId = tab.id; }}
			>
				{#if tabDirty(tab)}<span class="tab-dirty-dot" aria-label="Unsaved">●</span>{/if}
				<span class="tab-name">{tabLabel(tab)}</span>
				{#if closingTabId === tab.id}
					<span class="tab-close-confirm">
						Unsaved —
						<button onclick={(e) => { e.stopPropagation(); forceCloseTab(tab.id); }}>Discard</button>
						<button onclick={(e) => { e.stopPropagation(); closingTabId = null; }}>Keep</button>
					</span>
				{:else}
					<button
						class="tab-close-btn"
						aria-label="Close tab"
						onclick={(e) => { e.stopPropagation(); requestCloseTab(tab.id); }}
					>×</button>
				{/if}
			</div>
		{/each}
		<button class="new-tab-btn" onclick={() => newTab()} aria-label="New tab" title="New tab">+</button>
	</div>

	<!-- Toolbar -->
	<div class="editor-toolbar" role="toolbar" aria-label="Editor toolbar">
		<div class="editor-actions">
			<button onclick={save} title="Save (Ctrl+S)" class="tb-btn" class:has-changes={isDirty} aria-label="Save">
				<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 2h8l5 5v11a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z"/><rect x="7" y="2" width="6" height="5"/><rect x="4" y="11" width="12" height="7"/></svg>
				Save
			</button>
			<button onclick={saveAs} title="Save As…" class="tb-btn" aria-label="Save as">Save As…</button>
			<button onclick={openFind} title="Find (Ctrl+F)" class="tb-btn" aria-label="Find">Find</button>
			<button onclick={openReplace} title="Replace (Ctrl+H)" class="tb-btn" aria-label="Replace">Replace</button>
		</div>
	</div>

	<!-- Find / Replace panel -->
	{#if findOpen}
		<div class="find-panel" role="search" aria-label="Find and replace">
			<div class="find-row">
				<span class="find-label">Find:</span>
				<input
					bind:this={findInputEl}
					bind:value={findQuery}
					placeholder="Search…"
					class="find-input"
					onkeydown={(e) => {
						if (e.key === 'Enter') { e.shiftKey ? findPrev() : findNext(); }
						if (e.key === 'Escape') { e.stopPropagation(); closeFind(); }
					}}
					aria-label="Find text"
				/>
				<button class="find-btn" onclick={findPrev} aria-label="Previous match" title="Previous">↑</button>
				<button class="find-btn" onclick={findNext} aria-label="Next match" title="Next">↓</button>
				<span class="find-count" aria-live="polite">
					{#if findQuery}
						{findResults().length ? `${findIdx + 1}/${findResults().length} found` : '0/0'}
					{/if}
				</span>
				<button class="find-close" onclick={closeFind} aria-label="Close find panel">×</button>
			</div>
			{#if replaceMode}
				<div class="find-row">
					<span class="find-label">Replace:</span>
					<input
						bind:value={replaceStr}
						placeholder="Replace with…"
						class="find-input"
						aria-label="Replace text"
						onkeydown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); closeFind(); } }}
					/>
					<button class="find-btn" onclick={replaceOne} aria-label="Replace current">Replace</button>
					<button class="find-btn" onclick={replaceAll} aria-label="Replace all">Replace All</button>
				</div>
			{/if}
		</div>
	{/if}

	<!-- Go to line panel -->
	{#if gotoOpen}
		<div class="find-panel" role="search" aria-label="Go to line">
			<div class="find-row">
				<span class="find-label">Go to line:</span>
				<input
					bind:this={gotoInputEl}
					bind:value={gotoLine}
					type="number"
					min="1"
					class="find-input find-input--narrow"
					aria-label="Line number"
					onkeydown={(e) => {
						if (e.key === 'Enter') executeGoto();
						if (e.key === 'Escape') { e.stopPropagation(); closeGoto(); }
					}}
				/>
				<button class="find-btn" onclick={executeGoto}>Go</button>
				<button class="find-close" onclick={closeGoto} aria-label="Close go to line">×</button>
			</div>
		</div>
	{/if}

	<!-- Editor scroller (textarea + syntax highlight overlay) -->
	<div class="editor-scroller">
		<pre
			bind:this={preEl}
			class="syntax-highlight"
			aria-hidden="true"
		>{@html highlight(activeTab.content, lang())}</pre>
		<textarea
			bind:this={textareaEl}
			value={activeTab.content}
			oninput={(e) => {
				activeUpdate({ content: (e.target as HTMLTextAreaElement).value });
				syncScroll();
			}}
			onscroll={syncScroll}
			onkeydown={handleEditorKey}
			onselectionchange={updateCaret}
			onclick={updateCaret}
			onkeyup={updateCaret}
			class="editor-textarea"
			spellcheck={false}
			autocomplete="off"
			autocapitalize="off"
			aria-label="Text editor content"
		></textarea>
	</div>

	<!-- Status bar -->
	<div class="editor-statusbar" role="status" aria-live="off">
		<span class="sb-item">Ln {caretLine}, Col {caretCol}</span>
		<span class="sb-sep" aria-hidden="true">·</span>
		<span class="sb-item">{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
		<span class="sb-sep" aria-hidden="true">·</span>
		<span class="sb-item">{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
		{#if activeTab.filePath}
			<span class="sb-sep" aria-hidden="true">·</span>
			<span class="sb-item sb-path" title={activeTab.filePath}>{activeTab.filePath}</span>
		{/if}
		{#if fileType()}
			<span class="sb-sep" aria-hidden="true">·</span>
			<span class="sb-item sb-filetype">
				<span class="ft-dot" style="background:{fileType()!.color}" aria-hidden="true"></span>
				{fileType()!.label}
			</span>
		{/if}
	</div>

	<!-- Save As modal -->
	{#if saveAsOpen}
		<div class="modal-overlay" role="dialog" aria-modal="true" aria-label="Save As">
			<div class="modal-card">
				<h2 class="modal-title">Save As</h2>
				<input
					class="modal-input"
					bind:value={saveAsPath}
					placeholder="/home/student/file.txt"
					aria-label="File path"
					onkeydown={(e) => {
						if (e.key === 'Enter') commitSaveAs();
						if (e.key === 'Escape') saveAsOpen = false;
					}}
				/>
				<div class="modal-actions">
					<button class="modal-btn modal-btn--primary" onclick={commitSaveAs}>Save</button>
					<button class="modal-btn" onclick={() => (saveAsOpen = false)}>Cancel</button>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--win-bg);
		color: var(--text);
		overflow: hidden;
		position: relative;
	}

	/* ── Tab bar ── */
	.editor-tabs {
		display: flex;
		align-items: stretch;
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		overflow-x: auto;
		flex-shrink: 0;
		height: 32px;
		scrollbar-width: none;
	}
	.editor-tabs::-webkit-scrollbar { display: none; }

	.editor-tab {
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 0 12px;
		border: none;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 0.75rem;
		border-right: 1px solid var(--border);
		white-space: nowrap;
		min-width: 80px;
		transition: background 0.1s;
		position: relative;
		flex-shrink: 0;
	}
	.editor-tab.active { background: var(--win-bg); color: var(--text); border-bottom: 2px solid var(--accent); }
	.editor-tab:hover:not(.active) { background: var(--surface3); }

	.tab-dirty-dot { color: var(--accent); font-size: 0.8rem; line-height: 1; }
	.tab-name { overflow: hidden; text-overflow: ellipsis; max-width: 110px; }

	.tab-close-btn {
		background: none;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 0.9rem;
		padding: 0 2px;
		line-height: 1;
		border-radius: 3px;
	}
	.tab-close-btn:hover { color: var(--term-error); background: rgba(247, 118, 142, 0.15); }

	.tab-close-confirm {
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: 0.7rem;
		color: var(--term-error);
		white-space: nowrap;
	}
	.tab-close-confirm button {
		padding: 1px 6px;
		border-radius: 3px;
		border: 1px solid var(--border);
		background: var(--surface3);
		color: var(--text);
		cursor: pointer;
		font-size: 0.68rem;
		line-height: 1.4;
	}
	.tab-close-confirm button:first-of-type { border-color: var(--term-error); color: var(--term-error); }
	.tab-close-confirm button:first-of-type:hover { background: rgba(247, 118, 142, 0.15); }

	.new-tab-btn {
		padding: 0 12px;
		background: transparent;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 1.1rem;
		flex-shrink: 0;
		line-height: 1;
	}
	.new-tab-btn:hover { background: var(--surface3); }

	/* ── Toolbar ── */
	.editor-toolbar {
		display: flex;
		align-items: center;
		padding: 4px 10px;
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		flex-shrink: 0;
		gap: 8px;
	}

	.editor-actions { display: flex; gap: 4px; flex-shrink: 0; }

	.tb-btn {
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 4px 10px;
		border-radius: 5px;
		border: 1px solid var(--border);
		background: var(--surface3);
		color: var(--text);
		cursor: pointer;
		font-size: 0.75rem;
		transition: background 0.1s;
	}
	.tb-btn:hover { filter: brightness(1.1); }
	.tb-btn.has-changes { border-color: var(--accent); color: var(--accent); }

	/* ── Find / Replace / Goto panel ── */
	.find-panel {
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		padding: 6px 12px;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		gap: 5px;
	}

	.find-row { display: flex; align-items: center; gap: 6px; }

	.find-label {
		font-size: 0.75rem;
		color: var(--text-muted);
		white-space: nowrap;
		min-width: 55px;
	}

	.find-input {
		flex: 1;
		background: var(--surface3);
		border: 1px solid var(--border);
		border-radius: 4px;
		color: var(--text);
		font-size: 0.78rem;
		padding: 3px 8px;
		outline: none;
		font-family: var(--font-mono);
	}
	.find-input:focus { border-color: var(--accent); }
	.find-input--narrow { flex: 0 0 70px; }

	.find-btn {
		padding: 3px 8px;
		border-radius: 4px;
		border: 1px solid var(--border);
		background: var(--surface3);
		color: var(--text);
		cursor: pointer;
		font-size: 0.75rem;
	}
	.find-btn:hover { filter: brightness(1.1); }

	.find-count {
		font-size: 0.72rem;
		color: var(--text-muted);
		white-space: nowrap;
		min-width: 60px;
	}

	.find-close {
		background: none;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		padding: 0 4px;
		font-size: 1rem;
		border-radius: 3px;
		margin-left: auto;
	}
	.find-close:hover { background: rgba(255, 255, 255, 0.1); color: var(--text); }

	/* ── Editor scroller (overlay technique) ── */
	.editor-scroller {
		position: relative;
		flex: 1;
		overflow: hidden;
	}

	.syntax-highlight {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 12px 14px;
		background: var(--term-bg);
		color: var(--term-text);
		font-family: var(--font-mono);
		font-size: 0.84rem;
		line-height: 1.6;
		tab-size: 2;
		white-space: pre-wrap;
		word-break: break-all;
		overflow: auto;
		pointer-events: none;
		z-index: 0;
		border: none;
		box-sizing: border-box;
	}
	.syntax-highlight::-webkit-scrollbar { display: none; }

	.editor-textarea {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 12px 14px;
		background: transparent;
		color: transparent;
		caret-color: var(--accent);
		border: none;
		outline: none;
		font-family: var(--font-mono);
		font-size: 0.84rem;
		line-height: 1.6;
		resize: none;
		tab-size: 2;
		z-index: 1;
		box-sizing: border-box;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.editor-textarea::selection { background: rgba(122, 162, 247, 0.35); }
	.editor-textarea::-webkit-scrollbar { width: 6px; }
	.editor-textarea::-webkit-scrollbar-track { background: transparent; }
	.editor-textarea::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }

	/* ── Status bar ── */
	.editor-statusbar {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 3px 12px;
		background: var(--surface2);
		border-top: 1px solid var(--border);
		flex-shrink: 0;
		font-size: 0.72rem;
		color: var(--text-muted);
	}

	.sb-sep { color: var(--border); }

	.sb-path {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		flex: 1;
		text-align: right;
		font-family: var(--font-mono);
	}

	.sb-filetype { display: flex; align-items: center; gap: 5px; margin-left: auto; }

	.ft-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }

	/* ── Modal ── */
	.modal-overlay {
		position: absolute;
		inset: 0;
		z-index: 100;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.modal-card {
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 20px 24px;
		min-width: 300px;
		max-width: 420px;
		width: 100%;
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.modal-title { font-size: 0.9rem; font-weight: 600; color: var(--text); margin: 0; }

	.modal-input {
		width: 100%;
		padding: 7px 10px;
		border-radius: 5px;
		border: 1px solid var(--border);
		background: var(--term-bg);
		color: var(--text);
		font-size: 0.82rem;
		font-family: var(--font-mono);
		outline: none;
		box-sizing: border-box;
	}
	.modal-input:focus { border-color: var(--accent); }

	.modal-actions { display: flex; gap: 8px; justify-content: flex-end; }

	.modal-btn {
		padding: 6px 16px;
		border-radius: 5px;
		border: 1px solid var(--border);
		background: var(--surface3);
		color: var(--text);
		cursor: pointer;
		font-size: 0.8rem;
		transition: filter 0.1s;
	}
	.modal-btn:hover { filter: brightness(1.15); }
	.modal-btn--primary { background: var(--accent); border-color: var(--accent); color: #fff; }

	/* ── Syntax token colours (global so @html spans render correctly) ── */
	:global(.tok-keyword)  { color: #bb9af7; }
	:global(.tok-string)   { color: #9ece6a; }
	:global(.tok-comment)  { color: #565f89; font-style: italic; }
	:global(.tok-number)   { color: #ff9e64; }
	:global(.tok-function) { color: #7dcfff; }
	:global(.tok-variable) { color: #e0af68; }
	:global(.tok-heading)  { color: #7aa2f7; font-weight: bold; }
	:global(.tok-bold)     { font-weight: bold; color: var(--text); }
	:global(.tok-italic)   { font-style: italic; color: var(--text); }
	:global(.tok-code)     { background: var(--surface3); border-radius: 3px; font-family: var(--font-mono); }
	:global(.tok-key)      { color: #7dcfff; }
	:global(.tok-section)  { color: #bb9af7; font-weight: bold; }
</style>
