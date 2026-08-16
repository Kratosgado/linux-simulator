<script lang="ts">
	import type { AppContext } from '$lib/os/app-registry.js';
	import { appSettings } from '$lib/os/settings.svelte.js';
	import { lessonProgress } from '$lib/apps/lessons/store.svelte.js';

	let { ctx }: { ctx: AppContext } = $props();

	let activeTab = $state<'appearance' | 'system' | 'data'>('appearance');
	let confirmReset = $state(false);
	let importError = $state<string | null>(null);
	let importSuccess = $state(false);

	const wallpapers = [
		{ id: 'default', label: 'Tokyo Night Sky (default)', value: 'url(/wallpaper.svg) center / cover no-repeat' },
		{ id: 'tokyo', label: 'Tokyo Night', value: 'linear-gradient(135deg, #1a1b26 0%, #1f2335 100%)' },
		{ id: 'ocean', label: 'Ocean Blue', value: 'linear-gradient(135deg, #0d1b2a 0%, #1e3a5f 100%)' },
		{ id: 'forest', label: 'Forest', value: 'linear-gradient(135deg, #0f1f0f 0%, #1a3a20 100%)' },
		{ id: 'dawn', label: 'Dawn', value: 'linear-gradient(135deg, #2d1b2e 0%, #4a1962 100%)' },
		{ id: 'slate', label: 'Slate', value: 'linear-gradient(135deg, #1e2030 0%, #2e3250 100%)' },
		{ id: 'midnight', label: 'Midnight', value: 'linear-gradient(160deg, #000000 0%, #1a1a2e 60%, #16213e 100%)' },
		{ id: 'aurora', label: 'Aurora', value: 'linear-gradient(135deg, #0a0a0a 0%, #003d2e 50%, #001a3d 100%)' },
		{ id: 'dusk', label: 'Dusk', value: 'linear-gradient(135deg, #1a0533 0%, #2d1b69 50%, #0d1b3e 100%)' },
		{ id: 'crimson', label: 'Crimson', value: 'linear-gradient(135deg, #1a0000 0%, #3d0000 60%, #1a0010 100%)' },
		{ id: 'desert', label: 'Desert', value: 'linear-gradient(135deg, #1a1000 0%, #3d2800 60%, #1a0d00 100%)' }
	];

	let customColor = $state('#1a1b26');
	let imageError = $state<string | null>(null);

	const isImageWallpaper = $derived(appSettings.wallpaper.startsWith('url('));

	function applyWallpaper(value: string) {
		appSettings.setWallpaper(value);
	}

	function applyCustomColor() {
		appSettings.setWallpaper(customColor);
	}

	function pickImage() {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = 'image/*';
		input.onchange = () => {
			const file = input.files?.[0];
			if (!file) return;
			imageError = null;
			const reader = new FileReader();
			reader.onload = () => {
				const dataUrl = reader.result as string;
				appSettings.setWallpaper(`url(${dataUrl}) center / cover no-repeat`);
			};
			reader.onerror = () => { imageError = 'Failed to read image.'; };
			reader.readAsDataURL(file);
		};
		input.click();
	}

	async function resetFilesystem() {
		if (!confirmReset) {
			confirmReset = true;
			setTimeout(() => (confirmReset = false), 5000);
			return;
		}
		confirmReset = false;
		ctx.fs.reset();
		lessonProgress.reset();
	}

	function exportFilesystem() {
		const snap = ctx.fs.getSnapshot();
		const json = JSON.stringify(snap, null, 2);
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `linux-sim-fs-${Date.now()}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	function importFilesystem() {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = '.json,application/json';
		input.onchange = async () => {
			const file = input.files?.[0];
			if (!file) return;
			importError = null;
			importSuccess = false;
			try {
				const text = await file.text();
				const data = JSON.parse(text);
				if (!data.root || !data.version) throw new Error('Invalid filesystem format');
				ctx.fs.importSnapshot(data);
				importSuccess = true;
				setTimeout(() => (importSuccess = false), 3000);
			} catch (e) {
				importError = (e as Error).message;
			}
		};
		input.click();
	}
</script>

<div class="settings">
	<!-- Tab bar -->
	<div class="tab-bar" role="tablist">
		<button
			role="tab"
			class="tab"
			class:active={activeTab === 'appearance'}
			onclick={() => (activeTab = 'appearance')}
			aria-selected={activeTab === 'appearance'}
		>Appearance</button>
		<button
			role="tab"
			class="tab"
			class:active={activeTab === 'system'}
			onclick={() => (activeTab = 'system')}
			aria-selected={activeTab === 'system'}
		>System</button>
		<button
			role="tab"
			class="tab"
			class:active={activeTab === 'data'}
			onclick={() => (activeTab = 'data')}
			aria-selected={activeTab === 'data'}
		>Data</button>
	</div>

	<div class="tab-content">
		<!-- Appearance tab -->
		{#if activeTab === 'appearance'}
			<section class="settings-section" aria-labelledby="theme-heading">
				<h3 id="theme-heading" class="section-title">Theme</h3>
				<div class="theme-options">
					<label class="theme-option" class:active={appSettings.theme === 'dark'}>
						<input
							type="radio"
							name="theme"
							value="dark"
							checked={appSettings.theme === 'dark'}
							onchange={() => appSettings.setTheme('dark')}
						/>
						<div class="theme-preview dark-preview">
							<div class="preview-titlebar"></div>
							<div class="preview-body"></div>
						</div>
						<span>Dark</span>
					</label>
					<label class="theme-option" class:active={appSettings.theme === 'light'}>
						<input
							type="radio"
							name="theme"
							value="light"
							checked={appSettings.theme === 'light'}
							onchange={() => appSettings.setTheme('light')}
						/>
						<div class="theme-preview light-preview">
							<div class="preview-titlebar"></div>
							<div class="preview-body"></div>
						</div>
						<span>Light</span>
					</label>
				</div>
			</section>

			<section class="settings-section" aria-labelledby="wallpaper-heading">
				<h3 id="wallpaper-heading" class="section-title">Wallpaper</h3>

				<!-- Featured default wallpaper -->
				<button
					class="wallpaper-featured"
					class:selected={appSettings.wallpaper === wallpapers[0].value}
					onclick={() => applyWallpaper(wallpapers[0].value)}
					title={wallpapers[0].label}
					aria-label="{wallpapers[0].label}{appSettings.wallpaper === wallpapers[0].value ? ' (selected)' : ''}"
				>
					<img src="/wallpaper.svg" alt="" class="featured-img" aria-hidden="true"/>
					<span class="featured-label">{wallpapers[0].label}</span>
				</button>

				<!-- Gradient / color swatches -->
				<div class="wallpaper-grid">
					{#each wallpapers.slice(1) as wp (wp.id)}
						<button
							class="wallpaper-swatch"
							class:selected={appSettings.wallpaper === wp.value}
							style="background: {wp.value}"
							onclick={() => applyWallpaper(wp.value)}
							title={wp.label}
							aria-label="{wp.label}{appSettings.wallpaper === wp.value ? ' (selected)' : ''}"
						></button>
					{/each}
				</div>
				<div class="wallpaper-actions">
					<button class="action-btn" onclick={pickImage}>
						<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
							<rect x="2" y="4" width="16" height="12" rx="2"/>
							<circle cx="7" cy="9" r="1.5" fill="currentColor" stroke="none"/>
							<path d="M2 14l4-4 3 3 3-3 4 4"/>
						</svg>
						Choose Image…
					</button>
					{#if isImageWallpaper}
						<span class="image-wallpaper-badge">Custom image active</span>
					{/if}
				</div>
				{#if imageError}
					<p class="import-error" role="alert">{imageError}</p>
				{/if}
				<div class="custom-color-row">
					<label class="toggle-label" for="custom-wallpaper">Custom color</label>
					<input
						id="custom-wallpaper"
						type="color"
						bind:value={customColor}
						class="color-input"
					/>
					<button class="action-btn" onclick={applyCustomColor}>Apply</button>
				</div>
			</section>
		{/if}

		<!-- System tab -->
		{#if activeTab === 'system'}
			<section class="settings-section">
				<h3 class="section-title">Terminal Tips</h3>
				<label class="toggle-row">
					<div class="toggle-info">
						<span class="toggle-label">Show beginner tips</span>
						<span class="toggle-desc">Friendly hints in the terminal for common mistakes</span>
					</div>
					<button
						class="toggle-btn"
						class:on={appSettings.showTips}
						onclick={() => appSettings.setShowTips(!appSettings.showTips)}
						role="switch"
						aria-checked={appSettings.showTips}
						aria-label="Toggle tips"
					>
						<span class="toggle-thumb"></span>
					</button>
				</label>
			</section>

			<section class="settings-section">
				<h3 class="section-title">Sounds</h3>
				<label class="toggle-row">
					<div class="toggle-info">
						<span class="toggle-label">System sounds</span>
						<span class="toggle-desc">Play audio feedback for window open/close and notifications</span>
					</div>
					<button
						class="toggle-btn"
						class:on={appSettings.soundsEnabled}
						onclick={() => appSettings.setSoundsEnabled(!appSettings.soundsEnabled)}
						role="switch"
						aria-checked={appSettings.soundsEnabled}
						aria-label="Toggle system sounds"
					>
						<span class="toggle-thumb"></span>
					</button>
				</label>
				<label class="toggle-row" style="margin-top: 10px;">
					<div class="toggle-info">
						<span class="toggle-label">Terminal bell</span>
						<span class="toggle-desc">Play a tone when the terminal bell character is output</span>
					</div>
					<button
						class="toggle-btn"
						class:on={appSettings.terminalBell}
						onclick={() => appSettings.setTerminalBell(!appSettings.terminalBell)}
						role="switch"
						aria-checked={appSettings.terminalBell}
						aria-label="Toggle terminal bell"
					>
						<span class="toggle-thumb"></span>
					</button>
				</label>
			</section>

			<section class="settings-section">
				<h3 class="section-title">About</h3>
				<div class="about-info">
					<div class="about-row"><span class="about-key">Version</span><span class="about-val">1.1.0</span></div>
					<div class="about-row"><span class="about-key">User</span><span class="about-val">student</span></div>
					<div class="about-row"><span class="about-key">Hostname</span><span class="about-val">linux-sim</span></div>
					<div class="about-row"><span class="about-key">Kernel</span><span class="about-val">6.1.0-sim</span></div>
				</div>
			</section>
		{/if}

		<!-- Data tab -->
		{#if activeTab === 'data'}
			<section class="settings-section">
				<h3 class="section-title">Filesystem</h3>
				<p class="section-desc">Export your filesystem to a JSON file or import a previously saved snapshot.</p>
				<div class="btn-row">
					<button class="action-btn" onclick={exportFilesystem}>
						<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 17h14M10 3v10M6 9l4 4 4-4"/></svg>
						Export Filesystem
					</button>
					<button class="action-btn" onclick={importFilesystem}>
						<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 17h14M10 13V3M6 7l4-4 4 4"/></svg>
						Import Filesystem
					</button>
				</div>
				{#if importError}
					<p class="import-error" role="alert">Error: {importError}</p>
				{/if}
				{#if importSuccess}
					<p class="import-success" role="status">Filesystem imported successfully!</p>
				{/if}
			</section>

			<section class="settings-section danger-section">
				<h3 class="section-title danger-title">Reset</h3>
				<p class="section-desc">Wipe the filesystem and lesson progress, restoring to factory defaults. This cannot be undone.</p>
				{#if confirmReset}
					<div class="confirm-row">
						<span class="confirm-text">Are you sure? Click again to confirm.</span>
						<button class="reset-btn confirm" onclick={resetFilesystem}>Yes, Reset Everything</button>
						<button class="cancel-btn" onclick={() => (confirmReset = false)}>Cancel</button>
					</div>
				{:else}
					<button class="reset-btn" onclick={resetFilesystem}>Reset to Defaults</button>
				{/if}
			</section>
		{/if}
	</div>
</div>

<style>
	.settings {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--win-bg);
		color: var(--text);
		overflow: hidden;
	}

	.tab-bar {
		display: flex;
		border-bottom: 1px solid var(--border);
		background: var(--surface2);
		flex-shrink: 0;
		padding: 0 8px;
	}

	.tab {
		padding: 10px 16px;
		border: none;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 0.82rem;
		border-bottom: 2px solid transparent;
		transition: color 0.1s, border-color 0.1s;
	}
	.tab:hover { color: var(--text); }
	.tab.active { color: var(--accent); border-bottom-color: var(--accent); }

	.tab-content {
		flex: 1;
		overflow-y: auto;
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.settings-section {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px;
	}

	.section-title {
		margin: 0 0 12px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--text);
	}

	.section-desc {
		margin: 0 0 12px;
		font-size: 0.78rem;
		color: var(--text-muted);
		line-height: 1.4;
	}

	/* Theme picker */
	.theme-options {
		display: flex;
		gap: 16px;
	}

	.theme-option {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		cursor: pointer;
		font-size: 0.78rem;
		color: var(--text-muted);
	}
	.theme-option input { display: none; }
	.theme-option.active span { color: var(--text); font-weight: 500; }

	.theme-preview {
		width: 80px;
		height: 56px;
		border-radius: 6px;
		overflow: hidden;
		border: 2px solid transparent;
		transition: border-color 0.15s;
	}
	.theme-option.active .theme-preview { border-color: var(--accent); }

	.dark-preview { background: #1a1b26; }
	.dark-preview .preview-titlebar { height: 12px; background: #24283b; }
	.dark-preview .preview-body { flex: 1; height: 44px; background: #1a1b26; }

	.light-preview { background: #f8f9fa; }
	.light-preview .preview-titlebar { height: 12px; background: #e8eaed; }
	.light-preview .preview-body { flex: 1; height: 44px; background: #f8f9fa; }

	/* Wallpaper */
	.wallpaper-featured {
		width: 100%;
		height: 88px;
		border-radius: 8px;
		border: 2px solid var(--border);
		cursor: pointer;
		margin-bottom: 10px;
		position: relative;
		overflow: hidden;
		display: flex;
		align-items: flex-end;
		padding: 0;
		transition: border-color 0.15s;
	}
	.wallpaper-featured:hover { border-color: var(--accent); }
	.wallpaper-featured.selected { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-dim); }

	.featured-img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		pointer-events: none;
	}

	.featured-label {
		position: relative;
		width: 100%;
		text-align: left;
		padding: 4px 10px;
		font-size: 0.72rem;
		color: #c0caf5;
		background: rgba(4, 5, 8, 0.6);
		backdrop-filter: blur(4px);
	}

	/* Wallpaper grid */
	.wallpaper-grid {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}

	.wallpaper-swatch {
		width: 44px;
		height: 44px;
		border-radius: 6px;
		border: 2px solid var(--border);
		cursor: pointer;
		transition: border-color 0.1s, transform 0.1s;
	}
	.wallpaper-swatch:hover { border-color: var(--accent); transform: scale(1.05); }
	.wallpaper-swatch.selected { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-dim); }

	.wallpaper-actions {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-top: 10px;
	}

	.image-wallpaper-badge {
		font-size: 0.72rem;
		color: var(--accent);
		background: var(--accent-dim);
		border-radius: 10px;
		padding: 2px 10px;
	}

	.custom-color-row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
	}

	.color-input {
		width: 36px;
		height: 28px;
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 2px;
		background: var(--surface3);
		cursor: pointer;
	}

	/* Toggle */
	.toggle-row {
		display: flex;
		align-items: center;
		gap: 12px;
		justify-content: space-between;
		cursor: pointer;
	}

	.toggle-info { flex: 1; }
	.toggle-label { display: block; font-size: 0.82rem; color: var(--text); }
	.toggle-desc { display: block; font-size: 0.72rem; color: var(--text-muted); margin-top: 2px; }

	.toggle-btn {
		position: relative;
		width: 40px;
		height: 22px;
		border-radius: 11px;
		border: none;
		background: var(--surface3);
		cursor: pointer;
		transition: background 0.2s;
		flex-shrink: 0;
	}
	.toggle-btn.on { background: var(--accent); }

	.toggle-thumb {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: white;
		transition: left 0.2s;
	}
	.toggle-btn.on .toggle-thumb { left: 21px; }

	/* About */
	.about-info { display: flex; flex-direction: column; gap: 6px; }
	.about-row { display: flex; gap: 16px; font-size: 0.78rem; }
	.about-key { color: var(--text-muted); width: 80px; flex-shrink: 0; }
	.about-val { color: var(--text); font-family: var(--font-mono); }

	/* Buttons */
	.btn-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }

	.action-btn {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 7px 14px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface2);
		color: var(--text);
		cursor: pointer;
		font-size: 0.78rem;
		transition: background 0.1s;
	}
	.action-btn:hover { background: var(--surface3); }

	.import-error { margin: 8px 0 0; color: var(--term-error); font-size: 0.75rem; }
	.import-success { margin: 8px 0 0; color: var(--term-success); font-size: 0.75rem; }

	/* Danger */
	.danger-section { border-color: rgba(247, 118, 142, 0.3); }
	.danger-title { color: var(--term-error); }

	.reset-btn {
		padding: 7px 16px;
		border-radius: 6px;
		border: 1px solid var(--term-error);
		background: transparent;
		color: var(--term-error);
		cursor: pointer;
		font-size: 0.78rem;
		transition: background 0.1s;
	}
	.reset-btn:hover { background: rgba(247, 118, 142, 0.1); }
	.reset-btn.confirm { background: var(--term-error); color: white; }
	.reset-btn.confirm:hover { filter: brightness(1.1); }

	.confirm-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
	.confirm-text { font-size: 0.78rem; color: var(--term-error); }

	.cancel-btn {
		padding: 7px 14px;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: transparent;
		color: var(--text);
		cursor: pointer;
		font-size: 0.78rem;
		transition: background 0.1s;
	}
	.cancel-btn:hover { background: var(--surface3); }

	.tab-content::-webkit-scrollbar { width: 6px; }
	.tab-content::-webkit-scrollbar-track { background: transparent; }
	.tab-content::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
</style>
