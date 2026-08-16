<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import type { AppContext } from '$lib/os/app-registry.js';
	import { resolvePath, joinPath, dirname, basename, collapseTilde } from '$lib/vfs/path-utils.js';
	import { formatMode } from '$lib/vfs/permissions.js';
	import { VfsError, type FsNode } from '$lib/vfs/types.js';

	let { ctx }: { ctx: AppContext } = $props();

	const HOME = '/home/student';

	// ── State ────────────────────────────────────────────────────────────────
	let cwd = $state(HOME);
	let entries = $state<Array<{ name: string; node: FsNode }>>([]);
	let selected = $state<string | null>(null);
	let clipboard = $state<{ op: 'copy' | 'cut'; path: string } | null>(null);
	let showProperties = $state(false);
	let editingBreadcrumb = $state(false);
	let breadcrumbInput = $state('');
	let renaming = $state<string | null>(null);
	let renameValue = $state('');
	let error = $state<string | null>(null);

	// ── Live sync via VFS events ─────────────────────────────────────────────
	$effect(() => {
		loadEntries(cwd);
		const off = ctx.fs.on((event) => {
			const parentPath = dirname(event.path);
			if (parentPath === cwd || event.path === cwd || event.newPath?.startsWith(cwd)) {
				loadEntries(cwd);
			}
		});
		return off;
	});

	function loadEntries(path: string) {
		try {
			const raw = ctx.fs.readdir(path, ctx.permCtx);
			entries = raw
				.filter((e) => !e.name.startsWith('.'))
				.sort((a, b) => {
					if (a.node.type !== b.node.type) return a.node.type === 'dir' ? -1 : 1;
					return a.name.localeCompare(b.name);
				});
			error = null;
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
			entries = [];
		}
	}

	// ── Navigation ───────────────────────────────────────────────────────────
	const breadcrumbs = $derived.by(() => {
		const parts = cwd.split('/').filter(Boolean);
		const crumbs = [{ label: '/', path: '/' }];
		let acc = '';
		for (const p of parts) {
			acc += '/' + p;
			crumbs.push({ label: p, path: acc });
		}
		return crumbs;
	});

	function navigate(path: string) {
		cwd = path;
		selected = null;
		showProperties = false;
	}

	function openEntry(entry: { name: string; node: FsNode }) {
		const abs = joinPath(cwd, entry.name);
		if (entry.node.type === 'dir') {
			navigate(abs);
		} else {
			// Open in text editor
			wm.open('text-editor', { title: entry.name });
		}
	}

	function goUp() {
		if (cwd === '/') return;
		navigate(dirname(cwd));
	}

	// ── Breadcrumb editing ───────────────────────────────────────────────────
	function startBreadcrumbEdit() {
		breadcrumbInput = cwd;
		editingBreadcrumb = true;
	}

	function commitBreadcrumb(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			try {
				const abs = resolvePath(cwd, breadcrumbInput);
				const node = ctx.fs.stat(abs);
				if (node.type === 'dir') navigate(abs);
				else error = `Not a directory: ${breadcrumbInput}`;
			} catch {
				error = `No such directory: ${breadcrumbInput}`;
			}
			editingBreadcrumb = false;
		} else if (e.key === 'Escape') {
			editingBreadcrumb = false;
		}
	}

	// ── Toolbar actions ──────────────────────────────────────────────────────
	function newFolder() {
		const name = window.prompt('Folder name:');
		if (!name?.trim()) return;
		try {
			ctx.fs.mkdir(joinPath(cwd, name.trim()), ctx.permCtx);
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
		}
	}

	function newFile() {
		const name = window.prompt('File name:');
		if (!name?.trim()) return;
		try {
			ctx.fs.writeFile(joinPath(cwd, name.trim()), '', ctx.permCtx);
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
		}
	}

	function deleteSelected() {
		if (!selected) return;
		if (!window.confirm(`Delete "${selected}"?`)) return;
		try {
			ctx.fs.rm(joinPath(cwd, selected), ctx.permCtx, { recursive: true });
			selected = null;
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
		}
	}

	function copySelected() {
		if (!selected) return;
		clipboard = { op: 'copy', path: joinPath(cwd, selected) };
	}

	function cutSelected() {
		if (!selected) return;
		clipboard = { op: 'cut', path: joinPath(cwd, selected) };
	}

	function paste() {
		if (!clipboard) return;
		const destName = basename(clipboard.path);
		const dest = joinPath(cwd, destName);
		try {
			if (clipboard.op === 'copy') {
				const node = ctx.fs.stat(clipboard.path);
				ctx.fs.cp(clipboard.path, dest, ctx.permCtx, { recursive: node.type === 'dir' });
			} else {
				ctx.fs.mv(clipboard.path, dest, ctx.permCtx);
				clipboard = null;
			}
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
		}
	}

	function startRename(name: string) {
		renaming = name;
		renameValue = name;
	}

	function commitRename(e: KeyboardEvent) {
		if (e.key === 'Enter' && renaming && renameValue.trim()) {
			try {
				ctx.fs.mv(joinPath(cwd, renaming), joinPath(cwd, renameValue.trim()), ctx.permCtx);
				selected = renameValue.trim();
			} catch (ex) {
				error = ex instanceof VfsError ? ex.message : String(ex);
			}
			renaming = null;
		} else if (e.key === 'Escape') {
			renaming = null;
		}
	}

	// ── Properties ───────────────────────────────────────────────────────────
	const selectedNode = $derived.by(() => {
		if (!selected) return null;
		return entries.find((e) => e.name === selected)?.node ?? null;
	});

	function fmtDate(ts: number) {
		return new Date(ts).toLocaleString();
	}

	function fmtSize(node: FsNode): string {
		if (node.type === 'file') return `${node.content.length} bytes`;
		return '—';
	}
</script>

<div class="file-manager">
	<!-- Toolbar -->
	<div class="toolbar" role="toolbar" aria-label="File manager toolbar">
		<button onclick={goUp} title="Go up" aria-label="Go up" disabled={cwd === '/'}>
			<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><polyline points="5,12 10,7 15,12"/><line x1="10" y1="7" x2="10" y2="17"/></svg>
		</button>
		<div class="tb-sep"></div>
		<button onclick={newFolder} title="New Folder">
			<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><path d="M2 6a2 2 0 012-2h3l2 2h7a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/><line x1="10" y1="9" x2="10" y2="15"/><line x1="7" y1="12" x2="13" y2="12"/></svg>
			<span>New Folder</span>
		</button>
		<button onclick={newFile} title="New File">
			<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><path d="M13 2H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7z"/><polyline points="13,2 13,7 18,7"/><line x1="10" y1="10" x2="10" y2="15"/><line x1="7.5" y1="12.5" x2="12.5" y2="12.5"/></svg>
			<span>New File</span>
		</button>
		<div class="tb-sep"></div>
		<button onclick={copySelected} disabled={!selected} title="Copy">Copy</button>
		<button onclick={cutSelected} disabled={!selected} title="Cut">Cut</button>
		<button onclick={paste} disabled={!clipboard} title="Paste">Paste</button>
		<div class="tb-sep"></div>
		<button onclick={() => selected && startRename(selected)} disabled={!selected} title="Rename">Rename</button>
		<button onclick={deleteSelected} disabled={!selected} title="Delete" class="danger-btn">Delete</button>
		<div class="tb-sep"></div>
		<button
			onclick={() => (showProperties = !showProperties)}
			disabled={!selected}
			title="Properties"
			class:active={showProperties}
		>Properties</button>
	</div>

	<!-- Breadcrumb -->
	<div class="breadcrumb-bar" ondblclick={startBreadcrumbEdit}>
		{#if editingBreadcrumb}
			<!-- svelte-ignore a11y_autofocus -->
			<input
				class="breadcrumb-input"
				bind:value={breadcrumbInput}
				onkeydown={commitBreadcrumb}
				onblur={() => (editingBreadcrumb = false)}
				autofocus
				aria-label="Path input"
			/>
		{:else}
			<nav aria-label="Breadcrumb" class="breadcrumb-nav">
				{#each breadcrumbs as crumb, i}
					{#if i > 0}<span class="bc-sep">/</span>{/if}
					<button class="bc-item" onclick={() => navigate(crumb.path)}>{crumb.label}</button>
				{/each}
			</nav>
		{/if}
	</div>

	{#if error}
		<div class="fm-error" role="alert">{error} <button onclick={() => (error = null)}>×</button></div>
	{/if}

	<!-- Main content -->
	<div class="fm-body">
		<div
			class="file-grid"
			role="listbox"
			aria-label="Files"
			onclick={(e) => { if (e.target === e.currentTarget) selected = null; }}
		>
			{#if entries.length === 0 && !error}
				<div class="empty-msg">This folder is empty</div>
			{/if}
			{#each entries as entry (entry.name)}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="file-item"
					class:selected={selected === entry.name}
					class:is-dir={entry.node.type === 'dir'}
					role="option"
					aria-selected={selected === entry.name}
					tabindex="0"
					onclick={() => { selected = entry.name; showProperties = false; }}
					ondblclick={() => openEntry(entry)}
					onkeydown={(e) => {
						if (e.key === 'Enter') openEntry(entry);
						if (e.key === 'Delete') deleteSelected();
						if (e.key === 'F2') startRename(entry.name);
					}}
				>
					<div class="fi-icon" aria-hidden="true">
						{#if entry.node.type === 'dir'}
							<svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" fill="var(--fm-dir-color)"/></svg>
						{:else}
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="32" height="32"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13,2 13,9 20,9"/></svg>
						{/if}
					</div>

					{#if renaming === entry.name}
						<!-- svelte-ignore a11y_autofocus -->
						<input
							class="rename-input"
							bind:value={renameValue}
							onkeydown={commitRename}
							onblur={() => (renaming = null)}
							onclick={(e) => e.stopPropagation()}
							autofocus
							aria-label="Rename"
						/>
					{:else}
						<span class="fi-name" title={entry.name}>{entry.name}</span>
					{/if}
				</div>
			{/each}
		</div>

		<!-- Properties panel -->
		{#if showProperties && selectedNode}
			{@const node = selectedNode}
			<aside class="properties-panel" aria-label="File properties">
				<h3 class="props-title">Properties</h3>
				<div class="props-grid">
					<span class="prop-key">Name</span>
					<span class="prop-val">{selected}</span>
					<span class="prop-key">Type</span>
					<span class="prop-val">{node.type === 'dir' ? 'Directory' : 'File'}</span>
					<span class="prop-key">Size</span>
					<span class="prop-val">{fmtSize(node)}</span>
					<span class="prop-key">Owner</span>
					<span class="prop-val">{node.owner}</span>
					<span class="prop-key">Group</span>
					<span class="prop-val">{node.group}</span>
					<span class="prop-key">Mode</span>
					<span class="prop-val prop-mono">{formatMode(node.type, node.mode)}</span>
					<span class="prop-key">Modified</span>
					<span class="prop-val">{fmtDate(node.modifiedAt)}</span>
					<span class="prop-key">Created</span>
					<span class="prop-val">{fmtDate(node.createdAt)}</span>
				</div>
			</aside>
		{/if}
	</div>
</div>

<style>
	.file-manager {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--win-bg);
		color: var(--text);
		font-size: 0.82rem;
		overflow: hidden;
	}

	/* Toolbar */
	.toolbar {
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 4px 8px;
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		flex-shrink: 0;
		flex-wrap: wrap;
	}
	.toolbar button {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 4px 8px;
		border: none;
		background: transparent;
		color: var(--text);
		border-radius: 4px;
		cursor: pointer;
		font-size: 0.78rem;
		white-space: nowrap;
		transition: background 0.1s;
	}
	.toolbar button:hover:not(:disabled) { background: var(--surface3); }
	.toolbar button:disabled { opacity: 0.4; cursor: default; }
	.toolbar button.active { background: var(--surface3); }
	.toolbar button.danger-btn:hover:not(:disabled) { background: var(--term-error); color: #fff; }
	.tb-sep { width: 1px; height: 16px; background: var(--border); margin: 0 2px; }

	/* Breadcrumb */
	.breadcrumb-bar {
		padding: 4px 8px;
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		flex-shrink: 0;
		min-height: 28px;
		display: flex;
		align-items: center;
	}
	.breadcrumb-nav { display: flex; align-items: center; gap: 0; flex-wrap: wrap; }
	.bc-item {
		border: none;
		background: transparent;
		color: var(--accent);
		cursor: pointer;
		padding: 0 4px;
		font-size: 0.78rem;
		border-radius: 3px;
	}
	.bc-item:hover { background: var(--surface3); }
	.bc-sep { color: var(--text-muted); padding: 0 1px; }
	.breadcrumb-input {
		width: 100%;
		background: var(--surface3);
		border: 1px solid var(--accent);
		color: var(--text);
		border-radius: 4px;
		padding: 2px 6px;
		font-size: 0.78rem;
		outline: none;
	}

	/* Error */
	.fm-error {
		background: #ff3e3e22;
		color: var(--term-error);
		padding: 4px 12px;
		font-size: 0.78rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		border-bottom: 1px solid var(--term-error);
		flex-shrink: 0;
	}
	.fm-error button { border: none; background: transparent; cursor: pointer; color: inherit; }

	/* Body */
	.fm-body {
		display: flex;
		flex: 1;
		overflow: hidden;
	}

	/* File grid */
	.file-grid {
		flex: 1;
		overflow-y: auto;
		padding: 8px;
		display: flex;
		flex-wrap: wrap;
		align-content: flex-start;
		gap: 4px;
	}

	.empty-msg {
		width: 100%;
		text-align: center;
		color: var(--text-muted);
		padding: 32px;
		font-style: italic;
	}

	.file-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 8px 6px 6px;
		border-radius: 6px;
		border: 2px solid transparent;
		cursor: pointer;
		width: 80px;
		transition: background 0.1s;
		gap: 4px;
		outline: none;
	}
	.file-item:hover { background: var(--surface2); }
	.file-item.selected {
		background: var(--surface3);
		border-color: var(--accent);
	}
	.file-item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

	.fi-icon { flex-shrink: 0; }
	.fi-name {
		font-size: 0.72rem;
		text-align: center;
		word-break: break-word;
		line-height: 1.2;
		color: var(--text);
		max-width: 72px;
		overflow: hidden;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
	}
	.is-dir .fi-name { color: var(--fm-dir-color); }

	.rename-input {
		width: 70px;
		font-size: 0.72rem;
		background: var(--surface3);
		border: 1px solid var(--accent);
		color: var(--text);
		border-radius: 3px;
		padding: 1px 4px;
		text-align: center;
		outline: none;
	}

	/* Properties */
	.properties-panel {
		width: 200px;
		flex-shrink: 0;
		border-left: 1px solid var(--border);
		padding: 12px;
		overflow-y: auto;
		background: var(--surface2);
	}
	.props-title {
		font-size: 0.8rem;
		font-weight: 600;
		margin: 0 0 12px;
		color: var(--text);
	}
	.props-grid {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 6px 8px;
		align-items: start;
	}
	.prop-key { color: var(--text-muted); font-size: 0.72rem; }
	.prop-val { font-size: 0.72rem; word-break: break-all; color: var(--text); }
	.prop-mono { font-family: var(--font-mono); }

	/* Scrollbar */
	.file-grid::-webkit-scrollbar { width: 6px; }
	.file-grid::-webkit-scrollbar-track { background: transparent; }
	.file-grid::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
</style>
