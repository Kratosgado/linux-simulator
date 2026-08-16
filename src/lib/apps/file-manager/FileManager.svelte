<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import type { AppContext } from '$lib/os/app-registry.js';
	import { resolvePath, joinPath, dirname, basename, collapseTilde } from '$lib/vfs/path-utils.js';
	import { formatMode } from '$lib/vfs/permissions.js';
	import { VfsError, type FsNode } from '$lib/vfs/types.js';

	let { ctx }: { ctx: AppContext } = $props();

	const HOME = '/home/student';
	const TRASH = '/home/student/.local/share/Trash';

	const BOOKMARKS = [
		{ label: 'Home', path: HOME },
		{ label: 'Desktop', path: `${HOME}/Desktop` },
		{ label: 'Documents', path: `${HOME}/Documents` },
		{ label: 'Downloads', path: `${HOME}/Downloads` },
		{ label: 'Pictures', path: `${HOME}/Pictures` }
	];

	// ── State ────────────────────────────────────────────────────────────────
	let cwd = $state(HOME);
	let entries = $state<Array<{ name: string; node: FsNode }>>([]);
	let selected = $state<Set<string>>(new Set());
	let lastClickedName = $state<string | null>(null);
	let clipboard = $state<{ op: 'copy' | 'cut'; paths: string[] } | null>(null);
	let showProperties = $state(false);
	let editingBreadcrumb = $state(false);
	let breadcrumbInput = $state('');
	let renaming = $state<string | null>(null);
	let renameValue = $state('');
	let error = $state<string | null>(null);
	let modal = $state<{ type: 'file' | 'folder'; value: string } | null>(null);
	let showHidden = $state(false);
	let searchQuery = $state('');
	let sortBy = $state<'name' | 'size' | 'modified'>('name');
	let contextMenu = $state<{ x: number; y: number; target: string | null } | null>(null);
	let allEntries = $state<Array<{ name: string; node: FsNode }>>([]);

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
			allEntries = raw;
			error = null;
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
			allEntries = [];
		}
	}

	const entries_computed = $derived.by(() => {
		let result = [...allEntries];

		if (!showHidden) {
			result = result.filter((e) => !e.name.startsWith('.'));
		}

		if (searchQuery.trim()) {
			const q = searchQuery.trim().toLowerCase();
			result = result.filter((e) => e.name.toLowerCase().includes(q));
		}

		result.sort((a, b) => {
			if (a.node.type !== b.node.type) return a.node.type === 'dir' ? -1 : 1;
			if (sortBy === 'name') return a.name.localeCompare(b.name);
			if (sortBy === 'modified') return b.node.modifiedAt - a.node.modifiedAt;
			if (sortBy === 'size') {
				const sa = a.node.type === 'file' ? a.node.content.length : 0;
				const sb = b.node.type === 'file' ? b.node.content.length : 0;
				return sb - sa;
			}
			return a.name.localeCompare(b.name);
		});

		return result;
	});

	$effect(() => {
		entries = entries_computed;
	});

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
		selected = new Set();
		lastClickedName = null;
		showProperties = false;
		searchQuery = '';
		contextMenu = null;
	}

	function openEntry(entry: { name: string; node: FsNode }) {
		const abs = joinPath(cwd, entry.name);
		if (entry.node.type === 'dir') {
			navigate(abs);
		} else {
			wm.open('text-editor', { title: entry.name, file: abs });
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

	// ── Trash helpers ────────────────────────────────────────────────────────
	function ensureTrash() {
		if (!ctx.fs.exists(TRASH)) {
			ctx.fs.mkdir(TRASH, ctx.permCtx, { recursive: true });
		}
	}

	function moveToTrash(names: string[]) {
		ensureTrash();
		for (const name of names) {
			const src = joinPath(cwd, name);
			let dest = joinPath(TRASH, name);
			let suffix = 0;
			while (ctx.fs.exists(dest)) {
				suffix++;
				dest = joinPath(TRASH, `${name}_${suffix}`);
			}
			try {
				ctx.fs.mv(src, dest, ctx.permCtx);
			} catch (e) {
				error = e instanceof VfsError ? e.message : String(e);
			}
		}
		selected = new Set();
	}

	function emptyTrash() {
		ensureTrash();
		try {
			const items = ctx.fs.readdir(TRASH, ctx.permCtx);
			for (const item of items) {
				ctx.fs.rm(joinPath(TRASH, item.name), ctx.permCtx, { recursive: true });
			}
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
		}
	}

	// ── Toolbar actions ──────────────────────────────────────────────────────
	function openNewModal(type: 'file' | 'folder') {
		modal = { type, value: '' };
	}

	function commitModal() {
		if (!modal) return;
		const name = modal.value.trim();
		if (!name) {
			modal = null;
			return;
		}
		try {
			if (modal.type === 'folder') {
				ctx.fs.mkdir(joinPath(cwd, name), ctx.permCtx);
			} else {
				ctx.fs.writeFile(joinPath(cwd, name), '', ctx.permCtx);
			}
		} catch (e) {
			error = e instanceof VfsError ? e.message : String(e);
		}
		modal = null;
	}

	function cancelModal() {
		modal = null;
	}

	function deleteSelected() {
		if (selected.size === 0) return;
		moveToTrash([...selected]);
	}

	function copySelected() {
		if (selected.size === 0) return;
		clipboard = { op: 'copy', paths: [...selected].map((n) => joinPath(cwd, n)) };
	}

	function cutSelected() {
		if (selected.size === 0) return;
		clipboard = { op: 'cut', paths: [...selected].map((n) => joinPath(cwd, n)) };
	}

	function paste() {
		if (!clipboard) return;
		for (const srcPath of clipboard.paths) {
			const destName = basename(srcPath);
			const dest = joinPath(cwd, destName);
			try {
				if (clipboard.op === 'copy') {
					const node = ctx.fs.stat(srcPath);
					ctx.fs.cp(srcPath, dest, ctx.permCtx, { recursive: node.type === 'dir' });
				} else {
					ctx.fs.mv(srcPath, dest, ctx.permCtx);
				}
			} catch (e) {
				error = e instanceof VfsError ? e.message : String(e);
			}
		}
		if (clipboard.op === 'cut') clipboard = null;
	}

	function startRename(name: string) {
		renaming = name;
		renameValue = name;
	}

	function commitRename(e: KeyboardEvent) {
		if (e.key === 'Enter' && renaming && renameValue.trim()) {
			try {
				ctx.fs.mv(joinPath(cwd, renaming), joinPath(cwd, renameValue.trim()), ctx.permCtx);
				selected = new Set([renameValue.trim()]);
			} catch (ex) {
				error = ex instanceof VfsError ? ex.message : String(ex);
			}
			renaming = null;
		} else if (e.key === 'Escape') {
			renaming = null;
		}
	}

	// ── Selection ────────────────────────────────────────────────────────────
	function handleItemClick(e: MouseEvent, name: string) {
		if (e.ctrlKey || e.metaKey) {
			const next = new Set(selected);
			if (next.has(name)) next.delete(name);
			else next.add(name);
			selected = next;
			lastClickedName = name;
		} else if (e.shiftKey && lastClickedName) {
			const names = entries.map((en) => en.name);
			const fromIdx = names.indexOf(lastClickedName);
			const toIdx = names.indexOf(name);
			const lo = Math.min(fromIdx, toIdx);
			const hi = Math.max(fromIdx, toIdx);
			const range = names.slice(lo, hi + 1);
			selected = new Set(range);
		} else {
			selected = new Set([name]);
			lastClickedName = name;
		}
		showProperties = false;
	}

	// ── Context menu ─────────────────────────────────────────────────────────
	function showItemContextMenu(e: MouseEvent, name: string) {
		e.preventDefault();
		e.stopPropagation();
		if (!selected.has(name)) {
			selected = new Set([name]);
			lastClickedName = name;
		}
		const x = Math.min(e.clientX, window.innerWidth - 160);
		const y = Math.min(e.clientY, window.innerHeight - 240);
		contextMenu = { x, y, target: name };
	}

	function showGridContextMenu(e: MouseEvent) {
		e.preventDefault();
		const x = Math.min(e.clientX, window.innerWidth - 160);
		const y = Math.min(e.clientY, window.innerHeight - 200);
		contextMenu = { x, y, target: null };
	}

	function closeContextMenu() {
		contextMenu = null;
	}

	function ctxOpen() {
		if (!contextMenu?.target) return;
		const entry = entries.find((en) => en.name === contextMenu!.target);
		if (entry) openEntry(entry);
		closeContextMenu();
	}

	function ctxRename() {
		if (!contextMenu?.target) return;
		startRename(contextMenu.target);
		closeContextMenu();
	}

	function ctxCopy() {
		copySelected();
		closeContextMenu();
	}

	function ctxCut() {
		cutSelected();
		closeContextMenu();
	}

	function ctxPaste() {
		paste();
		closeContextMenu();
	}

	function ctxDelete() {
		deleteSelected();
		closeContextMenu();
	}

	function ctxProperties() {
		showProperties = !showProperties;
		closeContextMenu();
	}

	function ctxNewFile() {
		openNewModal('file');
		closeContextMenu();
	}

	function ctxNewFolder() {
		openNewModal('folder');
		closeContextMenu();
	}

	// ── Properties ───────────────────────────────────────────────────────────
	const firstSelected = $derived(selected.size === 1 ? [...selected][0] : null);
	const selectedNode = $derived.by(() => {
		if (!firstSelected) return null;
		return entries.find((e) => e.name === firstSelected)?.node ?? null;
	});

	function fmtDate(ts: number) {
		return new Date(ts).toLocaleString();
	}

	function fmtSize(node: FsNode): string {
		if (node.type === 'file') return `${node.content.length} bytes`;
		return '—';
	}

	// ── Keyboard shortcuts ───────────────────────────────────────────────────
	function handleKeydown(e: KeyboardEvent) {
		if (e.ctrlKey && e.key === 'h') {
			e.preventDefault();
			showHidden = !showHidden;
		}
	}

	const isInTrash = $derived(cwd === TRASH || cwd.startsWith(TRASH + '/'));
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="file-manager"
	onkeydown={handleKeydown}
	onclick={() => { if (contextMenu) closeContextMenu(); }}
>
	<!-- Toolbar -->
	<div class="toolbar" role="toolbar" aria-label="File manager toolbar">
		<button onclick={goUp} title="Go up" aria-label="Go up" disabled={cwd === '/'}>
			<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><polyline points="5,12 10,7 15,12"/><line x1="10" y1="7" x2="10" y2="17"/></svg>
		</button>
		<div class="tb-sep"></div>
		<button onclick={() => openNewModal('folder')} title="New Folder">
			<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><path d="M2 6a2 2 0 012-2h3l2 2h7a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/><line x1="10" y1="9" x2="10" y2="15"/><line x1="7" y1="12" x2="13" y2="12"/></svg>
			<span>New Folder</span>
		</button>
		<button onclick={() => openNewModal('file')} title="New File">
			<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><path d="M13 2H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7z"/><polyline points="13,2 13,7 18,7"/><line x1="10" y1="10" x2="10" y2="15"/><line x1="7.5" y1="12.5" x2="12.5" y2="12.5"/></svg>
			<span>New File</span>
		</button>
		<div class="tb-sep"></div>
		<button onclick={copySelected} disabled={selected.size === 0} title="Copy">Copy</button>
		<button onclick={cutSelected} disabled={selected.size === 0} title="Cut">Cut</button>
		<button onclick={paste} disabled={!clipboard} title="Paste">Paste</button>
		<div class="tb-sep"></div>
		<button onclick={() => firstSelected && startRename(firstSelected)} disabled={selected.size !== 1} title="Rename">Rename</button>
		{#if isInTrash}
			<button onclick={emptyTrash} title="Empty Trash" class="danger-btn">Empty Trash</button>
		{:else}
			<button onclick={deleteSelected} disabled={selected.size === 0} title="Delete" class="danger-btn">Delete</button>
		{/if}
		<div class="tb-sep"></div>
		<button
			onclick={() => (showProperties = !showProperties)}
			disabled={selected.size === 0}
			title="Properties"
			class:active={showProperties}
		>Properties</button>
		<div class="tb-sep"></div>
		<button
			onclick={() => (showHidden = !showHidden)}
			title="Toggle hidden files (Ctrl+H)"
			class:active={showHidden}
			aria-pressed={showHidden}
		>
			{#if showHidden}
				<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="10" cy="10" r="2.5"/></svg>
			{:else}
				<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="10" cy="10" r="2.5"/><line x1="3" y1="3" x2="17" y2="17"/></svg>
			{/if}
		</button>
		<div class="tb-right">
			<input
				class="search-input"
				type="search"
				placeholder="Search files…"
				bind:value={searchQuery}
				aria-label="Search files"
			/>
			<select class="sort-select" bind:value={sortBy} aria-label="Sort by">
				<option value="name">Name</option>
				<option value="size">Size</option>
				<option value="modified">Modified</option>
			</select>
		</div>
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
			{#if selected.size > 1}
				<span class="sel-count">{selected.size} selected</span>
			{/if}
			{#if searchQuery.trim()}
				<span class="search-count">{entries.length} found</span>
			{/if}
		{/if}
	</div>

	{#if error}
		<div class="fm-error" role="alert">{error} <button onclick={() => (error = null)}>×</button></div>
	{/if}

	<!-- Main content -->
	<div class="fm-body">
		<!-- Sidebar -->
		<aside class="sidebar" aria-label="Bookmarks">
			{#each BOOKMARKS as bm}
				<button
					class="sidebar-btn"
					class:active={cwd === bm.path}
					onclick={() => navigate(bm.path)}
				>{bm.label}</button>
			{/each}
			<div class="sidebar-sep"></div>
			<div class="sidebar-trash-row">
				<button
					class="sidebar-btn"
					class:active={cwd === TRASH}
					onclick={() => navigate(TRASH)}
				>Trash</button>
				<button class="sidebar-empty-btn" onclick={emptyTrash} title="Empty Trash">✕</button>
			</div>
		</aside>

		<!-- File grid -->
		<div
			class="file-grid"
			role="listbox"
			aria-label="Files"
			aria-multiselectable="true"
			tabindex="-1"
			onclick={(e) => { if (e.target === e.currentTarget) { selected = new Set(); lastClickedName = null; } }}
			onkeydown={(e) => { if (e.key === 'Escape') { selected = new Set(); lastClickedName = null; } }}
			oncontextmenu={showGridContextMenu}
		>
			{#if entries.length === 0 && !error}
				<div class="empty-msg">
					{searchQuery.trim() ? 'No files match your search' : 'This folder is empty'}
				</div>
			{/if}
			{#each entries as entry (entry.name)}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="file-item"
					class:selected={selected.has(entry.name)}
					class:is-dir={entry.node.type === 'dir'}
					role="option"
					aria-selected={selected.has(entry.name)}
					tabindex="0"
					onclick={(e) => handleItemClick(e, entry.name)}
					ondblclick={() => openEntry(entry)}
					oncontextmenu={(e) => showItemContextMenu(e, entry.name)}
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
					<span class="prop-val">{firstSelected}</span>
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

	<!-- Modal overlay -->
	{#if modal}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="modal-overlay"
			onclick={(e) => { if (e.target === e.currentTarget) cancelModal(); }}
			onkeydown={(e) => { if (e.key === 'Escape') cancelModal(); }}
		>
			<div class="modal-card" role="dialog" aria-modal="true" aria-label={modal.type === 'folder' ? 'New Folder' : 'New File'}>
				<h3 class="modal-title">{modal.type === 'folder' ? 'New Folder' : 'New File'}</h3>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					class="modal-input"
					type="text"
					placeholder={modal.type === 'folder' ? 'Folder name' : 'File name'}
					bind:value={modal.value}
					onkeydown={(e) => { if (e.key === 'Enter') commitModal(); if (e.key === 'Escape') cancelModal(); }}
					autofocus
				/>
				<div class="modal-actions">
					<button class="modal-btn" onclick={commitModal}>OK</button>
					<button class="modal-btn modal-cancel" onclick={cancelModal}>Cancel</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Context menu -->
	{#if contextMenu}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="context-menu"
			style="left: {contextMenu.x}px; top: {contextMenu.y}px;"
			onkeydown={(e) => { if (e.key === 'Escape') closeContextMenu(); }}
			onclick={(e) => e.stopPropagation()}
		>
			{#if contextMenu.target !== null}
				<button class="cm-btn" onclick={ctxOpen}>Open</button>
				<button class="cm-btn" onclick={ctxRename}>Rename</button>
				<div class="cm-sep"></div>
				<button class="cm-btn" onclick={ctxCopy}>Copy</button>
				<button class="cm-btn" onclick={ctxCut}>Cut</button>
				<div class="cm-sep"></div>
				<button class="cm-btn cm-danger" onclick={ctxDelete}>Delete</button>
				<div class="cm-sep"></div>
				<button class="cm-btn" onclick={ctxProperties}>Properties</button>
			{:else}
				<button class="cm-btn" onclick={ctxNewFile}>New File</button>
				<button class="cm-btn" onclick={ctxNewFolder}>New Folder</button>
				{#if clipboard}
					<div class="cm-sep"></div>
					<button class="cm-btn" onclick={ctxPaste}>Paste</button>
				{/if}
			{/if}
		</div>
	{/if}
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
		position: relative;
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

	.tb-right {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-left: auto;
	}

	.search-input {
		background: var(--surface3);
		border: 1px solid var(--border);
		color: var(--text);
		border-radius: 4px;
		padding: 3px 8px;
		font-size: 0.78rem;
		outline: none;
		max-width: 160px;
		width: 160px;
	}
	.search-input:focus { border-color: var(--accent); }

	.sort-select {
		background: var(--surface3);
		border: 1px solid var(--border);
		color: var(--text);
		border-radius: 4px;
		padding: 3px 6px;
		font-size: 0.78rem;
		outline: none;
		cursor: pointer;
	}
	.sort-select:focus { border-color: var(--accent); }

	/* Breadcrumb */
	.breadcrumb-bar {
		padding: 4px 8px;
		background: var(--surface2);
		border-bottom: 1px solid var(--border);
		flex-shrink: 0;
		min-height: 28px;
		display: flex;
		align-items: center;
		gap: 8px;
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
	.sel-count {
		font-size: 0.72rem;
		color: var(--accent);
		white-space: nowrap;
	}
	.search-count {
		font-size: 0.72rem;
		color: var(--text-muted);
		white-space: nowrap;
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

	/* Sidebar */
	.sidebar {
		width: 160px;
		flex-shrink: 0;
		background: var(--surface2);
		border-right: 1px solid var(--border);
		display: flex;
		flex-direction: column;
		padding: 6px 4px;
		gap: 1px;
		overflow-y: auto;
	}
	.sidebar-btn {
		display: block;
		width: 100%;
		text-align: left;
		background: transparent;
		border: none;
		color: var(--text);
		padding: 5px 8px;
		border-radius: 4px;
		font-size: 0.78rem;
		cursor: pointer;
		transition: background 0.1s;
	}
	.sidebar-btn:hover { background: var(--surface3); }
	.sidebar-btn.active { color: var(--accent); background: var(--surface3); }
	.sidebar-sep { height: 1px; background: var(--border); margin: 4px 0; }
	.sidebar-trash-row {
		display: flex;
		align-items: center;
		gap: 0;
	}
	.sidebar-trash-row .sidebar-btn { flex: 1; }
	.sidebar-empty-btn {
		background: transparent;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 0.7rem;
		padding: 4px 6px;
		border-radius: 4px;
		flex-shrink: 0;
	}
	.sidebar-empty-btn:hover { background: var(--surface3); color: var(--term-error); }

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
		border-color: color-mix(in srgb, var(--accent) 60%, transparent);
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

	/* Modal overlay */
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

	/* Context menu */
	.context-menu {
		position: fixed;
		z-index: 9999;
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 4px;
		min-width: 140px;
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
	}
	.cm-btn {
		display: block;
		width: 100%;
		text-align: left;
		background: transparent;
		border: none;
		color: var(--text);
		padding: 5px 10px;
		font-size: 0.78rem;
		border-radius: 4px;
		cursor: pointer;
	}
	.cm-btn:hover { background: var(--surface3); }
	.cm-btn.cm-danger:hover { background: var(--term-error); color: #fff; }
	.cm-sep { height: 1px; background: var(--border); margin: 3px 4px; }

	/* Scrollbar */
	.file-grid::-webkit-scrollbar { width: 6px; }
	.file-grid::-webkit-scrollbar-track { background: transparent; }
	.file-grid::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
	.sidebar::-webkit-scrollbar { width: 4px; }
	.sidebar::-webkit-scrollbar-track { background: transparent; }
	.sidebar::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
</style>
