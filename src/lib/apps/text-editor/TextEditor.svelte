<script lang="ts">
	import type { AppContext } from '$lib/os/app-registry.js';
	import { wm } from '$lib/os/window-manager.svelte.js';

	let {
		ctx,
		file = null,
		winId = null
	}: { ctx: AppContext; file?: string | null; winId?: string | null } = $props();

	let filePath = $state<string | null>(null);
	$effect.pre(() => { filePath = file ?? null; });
	let content = $state('');
	let savedContent = $state('');
	const isDirty = $derived(content !== savedContent);

	let textareaEl = $state<HTMLTextAreaElement | null>(null);
	let caretLine = $state(1);
	let caretCol = $state(1);

	$effect(() => {
		if (filePath) {
			try {
				const loaded = ctx.fs.readFile(filePath, ctx.permCtx);
				content = loaded;
				savedContent = loaded;
			} catch {
				content = '';
				savedContent = '';
			}
		}
	});

	$effect(() => {
		if (!winId) return;
		const win = wm.windows.find((w) => w.id === winId);
		if (!win) return;
		const name = filePath ? (filePath.split('/').pop() ?? 'Untitled') : 'Untitled';
		win.title = (isDirty ? '● ' : '') + name;
	});

	const wordCount = $derived(content.trim() ? content.trim().split(/\s+/).length : 0);
	const lineCount = $derived(content.split('\n').length);

	function updateCaret() {
		if (!textareaEl) return;
		const pos = textareaEl.selectionStart;
		const before = content.slice(0, pos);
		const lines = before.split('\n');
		caretLine = lines.length;
		caretCol = lines[lines.length - 1].length + 1;
	}

	function save() {
		if (!filePath) {
			saveAs();
			return;
		}
		try {
			ctx.fs.writeFile(filePath, content, ctx.permCtx);
			savedContent = content;
		} catch (e) {
			alert(`Save failed: ${(e as Error).message}`);
		}
	}

	function saveAs() {
		const defaultPath = filePath ?? '/home/student/untitled.txt';
		const path = window.prompt('Save as:', defaultPath);
		if (!path?.trim()) return;
		try {
			ctx.fs.writeFile(path.trim(), content, ctx.permCtx);
			filePath = path.trim();
			savedContent = content;
		} catch (e) {
			alert(`Save failed: ${(e as Error).message}`);
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.ctrlKey && e.key === 's') {
			e.preventDefault();
			save();
		}
		if (e.key === 'Tab') {
			e.preventDefault();
			const ta = textareaEl!;
			const start = ta.selectionStart;
			const end = ta.selectionEnd;
			content = content.slice(0, start) + '  ' + content.slice(end);
			requestAnimationFrame(() => {
				ta.selectionStart = ta.selectionEnd = start + 2;
			});
		}
	}

	const displayName = $derived(
		filePath ? (filePath.split('/').pop() ?? 'Untitled') : 'Untitled'
	);
</script>

<div class="editor">
	<div class="editor-toolbar" role="toolbar" aria-label="Editor toolbar">
		<span class="editor-filename" title={filePath ?? 'Untitled'}>
			{#if isDirty}<span class="dirty-dot" aria-label="Unsaved changes">●</span>{/if}
			{displayName}
		</span>
		<div class="editor-actions">
			<button onclick={save} title="Save (Ctrl+S)" class="tb-btn" class:has-changes={isDirty} aria-label="Save">
				<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 2h8l5 5v11a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z"/><rect x="7" y="2" width="6" height="5"/><rect x="4" y="11" width="12" height="7"/></svg>
				Save
			</button>
			<button onclick={saveAs} title="Save As…" class="tb-btn" aria-label="Save as">Save As…</button>
		</div>
	</div>

	<textarea
		bind:this={textareaEl}
		bind:value={content}
		onkeydown={handleKeydown}
		onselectionchange={updateCaret}
		onclick={updateCaret}
		onkeyup={updateCaret}
		class="editor-textarea"
		spellcheck={false}
		autocomplete="off"
		autocapitalize="off"
		aria-label="Text editor content"
	></textarea>

	<div class="editor-statusbar" role="status" aria-live="off">
		<span class="sb-item">Ln {caretLine}, Col {caretCol}</span>
		<span class="sb-sep" aria-hidden="true">·</span>
		<span class="sb-item">{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
		<span class="sb-sep" aria-hidden="true">·</span>
		<span class="sb-item">{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
		{#if filePath}
			<span class="sb-sep" aria-hidden="true">·</span>
			<span class="sb-item sb-path" title={filePath}>{filePath}</span>
		{/if}
	</div>
</div>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--win-bg);
		color: var(--text);
		overflow: hidden;
	}

	.editor-toolbar {
		display: flex;
		align-items: center;
		padding: 4px 10px;
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		flex-shrink: 0;
		gap: 8px;
	}

	.editor-filename {
		flex: 1;
		font-size: 0.8rem;
		color: var(--text-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		display: flex;
		align-items: center;
		gap: 5px;
	}

	.dirty-dot {
		color: var(--accent);
		font-size: 0.9rem;
		line-height: 1;
	}

	.editor-actions {
		display: flex;
		gap: 4px;
		flex-shrink: 0;
	}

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
	.tb-btn:hover { background: var(--surface3); filter: brightness(1.1); }
	.tb-btn.has-changes {
		border-color: var(--accent);
		color: var(--accent);
	}

	.editor-textarea {
		flex: 1;
		width: 100%;
		padding: 12px 14px;
		background: var(--term-bg);
		color: var(--term-text);
		border: none;
		outline: none;
		font-family: var(--font-mono);
		font-size: 0.84rem;
		line-height: 1.6;
		resize: none;
		caret-color: var(--accent);
		tab-size: 2;
	}

	.editor-textarea::selection {
		background: rgba(122, 162, 247, 0.3);
	}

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

	.editor-textarea::-webkit-scrollbar { width: 6px; }
	.editor-textarea::-webkit-scrollbar-track { background: transparent; }
	.editor-textarea::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
</style>
