<script lang="ts">
	import { wm } from '$lib/os/window-manager.svelte.js';
	import { lessonProgress } from '$lib/apps/lessons/store.svelte.js';
	import { sessionStore } from '$lib/os/session.svelte.js';
	import { appSettings } from '$lib/os/settings.svelte.js';
	import { notifications } from '$lib/os/notifications.svelte.js';
	import NotificationCenter from './NotificationCenter.svelte';

	let notifOpen = $state(false);

	let now = $state(new Date());
	$effect(() => {
		const id = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(id);
	});

	const weekday = $derived(now.toLocaleDateString([], { weekday: 'short' }));
	const dayMonth = $derived(
		now.toLocaleDateString([], { day: 'numeric', month: 'short' })
	);
	const timeStr = $derived(
		now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
	);

	const focusedWin = $derived(wm.windows.find((w) => w.id === wm.focusedId && !w.minimized));

	let quickOpen = $state(false);
	let calendarOpen = $state(false);
	let toastMsg = $state('');
	let toastTimer = 0;

	let volume = $state(75);
	let brightness = $state(80);
	let wifiOn = $state(true);
	let bluetoothOn = $state(false);
	let nightLight = $state(false);
	let darkStyle = $derived(appSettings.theme === 'dark');
	let powerMode = $state('balanced');
	let aeroplaneMode = $state(false);

	function showToast(msg: string) {
		toastMsg = msg;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toastMsg = ''), 2000) as unknown as number;
	}

	function sessionAction(action: string) {
		quickOpen = false;
		if (action === 'lock') {
			sessionStore.lock();
		} else {
			showToast(`Simulated: ${action}`);
		}
	}

	function closeAll() {
		quickOpen = false;
		calendarOpen = false;
		notifOpen = false;
	}

	function onTopbarClick(e: MouseEvent) {
		const target = e.target as Element;
		if (!target.closest('.tray-area') && !target.closest('.quick-panel')) quickOpen = false;
		if (!target.closest('.clock-btn') && !target.closest('.calendar-popup')) calendarOpen = false;
		if (!target.closest('.notif-area') && !target.closest('.nc-panel')) notifOpen = false;
	}

	function onDocClick(e: MouseEvent) {
		const target = e.target as Element;
		if (!target.closest('.topbar')) closeAll();
	}

	$effect(() => {
		document.addEventListener('click', onDocClick, true);
		return () => document.removeEventListener('click', onDocClick, true);
	});

	const calendarYear = $derived(now.getFullYear());
	const calendarMonth = $derived(now.getMonth());
	const calendarMonthName = $derived(now.toLocaleDateString([], { month: 'long', year: 'numeric' }));
	const today = $derived(now.getDate());

	const calendarDays = $derived(() => {
		const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
		const offset = (firstDay + 6) % 7;
		const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
		const cells: (number | null)[] = [];
		for (let i = 0; i < offset; i++) cells.push(null);
		for (let d = 1; d <= daysInMonth; d++) cells.push(d);
		while (cells.length % 7 !== 0) cells.push(null);
		return cells;
	});

	const dayHeaders = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="topbar" role="banner" onclick={onTopbarClick}>
	<!-- Left: Activities / Session button -->
	<div class="tb-left">
		<div class="session-area" style="position:relative">
			<button
				class="activities-btn"
				onclick={(e) => { e.stopPropagation(); quickOpen = !quickOpen; calendarOpen = false; }}
				title="Session"
				aria-label="Session menu"
				aria-expanded={quickOpen}
			>
				<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
					<rect x="0" y="0" width="6" height="6" rx="1"/>
					<rect x="8" y="0" width="6" height="6" rx="1"/>
					<rect x="0" y="8" width="6" height="6" rx="1"/>
					<rect x="8" y="8" width="6" height="6" rx="1"/>
				</svg>
			</button>
		</div>
		{#if focusedWin}
			<span class="focused-app" aria-label="Active application">{focusedWin.title}</span>
		{/if}
	</div>

	<!-- Center: Clock + Calendar + Notifications -->
	<div class="tb-center">
		<button
			class="clock-btn"
			aria-label="Date and time"
			onclick={(e) => { e.stopPropagation(); calendarOpen = !calendarOpen; quickOpen = false; }}
			aria-expanded={calendarOpen}
		>
			<span class="clock-weekday">{weekday}</span>
			<span class="clock-daymonth">{dayMonth}</span>
			<span class="clock-time">{timeStr}</span>
		</button>
		{#if calendarOpen}
			<div class="calendar-popup panel" role="dialog" aria-label="Calendar">
				<div class="cal-header">{calendarMonthName}</div>
				<div class="cal-grid">
					{#each dayHeaders as h}
						<div class="cal-dow">{h}</div>
					{/each}
					{#each calendarDays() as d}
						<div class="cal-day" class:cal-today={d === today} class:cal-empty={d === null}>
							{d ?? ''}
						</div>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Notifications bell -->
		<div class="notif-area" style="position:relative;">
			<button
				class="tray-btn notif-btn"
				title="Notifications"
				aria-label="Notifications{notifications.unreadCount ? `: ${notifications.unreadCount} unread` : ''}"
				aria-expanded={notifOpen}
				onclick={(e) => { e.stopPropagation(); notifOpen = !notifOpen; quickOpen = false; calendarOpen = false; }}
			>
				<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
					<path d="M10 2a6 6 0 00-6 6v3l-2 2v1h16v-1l-2-2V8a6 6 0 00-6-6z"/>
					<path d="M8 17a2 2 0 004 0"/>
				</svg>
				{#if notifications.unreadCount > 0}
					<span class="notif-badge" aria-hidden="true">
						{notifications.unreadCount > 9 ? '9+' : notifications.unreadCount}
					</span>
				{/if}
			</button>
			{#if notifOpen}
				<div class="notif-panel-anchor">
					<NotificationCenter />
				</div>
			{/if}
		</div>
	</div>

	<!-- Right: System tray -->
	<div class="tb-right">
		<button
			class="tray-btn lessons-badge"
			title="Lesson progress"
			aria-label="Lesson progress: {lessonProgress.completedCount} of {lessonProgress.totalSteps} steps"
			onclick={(e) => { e.stopPropagation(); wm.open('lessons'); }}
		>
			<svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
				<path d="M10 2.5L2 7l8 4.5L18 7 10 2.5z"/>
				<path d="M2 14l8 4.5L18 14"/>
				<path d="M2 10.5l8 4.5 8-4.5"/>
			</svg>
			<span>{lessonProgress.completedCount}/{lessonProgress.totalSteps}</span>
		</button>

		<div class="tray-area" style="position:relative;display:flex;align-items:center;gap:2px;">
			<button
				class="tray-btn"
				title="Network: Connected"
				aria-label="Network connected"
				onclick={(e) => { e.stopPropagation(); quickOpen = !quickOpen; calendarOpen = false; }}
			>
				<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
					<path d="M1 7.5c5-5 13-5 18 0"/>
					<path d="M4 10.5c3.5-3.5 8.5-3.5 12 0"/>
					<path d="M7.5 13.5c1.5-1.5 3.5-1.5 5 0"/>
					<circle cx="10" cy="16.5" r="1" fill="currentColor"/>
				</svg>
			</button>
			<button
				class="tray-btn"
				title="Volume"
				aria-label="Volume"
				onclick={(e) => { e.stopPropagation(); quickOpen = !quickOpen; calendarOpen = false; }}
			>
				<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
					<polygon points="2,7 6,7 11,3 11,17 6,13 2,13" fill="currentColor" stroke="none" opacity="0.7"/>
					<path d="M14 6c1.5 1 2.5 2.5 2.5 4s-1 3-2.5 4"/>
					<path d="M16.5 4c2 1.5 3.5 3.5 3.5 6s-1.5 4.5-3.5 6"/>
				</svg>
			</button>
			<button
				class="tray-btn battery-btn"
				title="Battery: 98%"
				aria-label="Battery 98%"
				onclick={(e) => { e.stopPropagation(); quickOpen = !quickOpen; calendarOpen = false; }}
			>
				<svg width="18" height="11" viewBox="0 0 22 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
					<rect x="0.6" y="0.6" width="18" height="10.8" rx="2"/>
					<line x1="19.6" y1="4" x2="21.4" y2="4" stroke="currentColor" stroke-width="1.5"/>
					<line x1="19.6" y1="8" x2="21.4" y2="8" stroke="currentColor" stroke-width="1.5"/>
					<rect x="2" y="2" width="15.4" height="8" rx="1" fill="var(--battery-fill, #9ece6a)" stroke="none"/>
				</svg>
				<span class="battery-pct">98%</span>
			</button>

			{#if quickOpen}
				<div class="quick-panel panel" role="dialog" aria-label="Quick Settings">
					<div class="qs-user-row">
						<div class="qs-avatar" aria-hidden="true">S</div>
						<span class="qs-username">student</span>
					</div>

					<div class="qs-session-btns" role="group" aria-label="Session options">
						<button class="qs-session-btn" onclick={() => sessionAction('lock')} aria-label="Lock Screen">
							<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="9" width="12" height="9" rx="2"/><path d="M7 9V6a3 3 0 016 0v3"/></svg>
						</button>
						<button class="qs-session-btn" onclick={() => sessionAction('Log Out')} aria-label="Log Out">
							<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13 14l4-4-4-4"/><path d="M17 10H8"/><path d="M8 3H4a1 1 0 00-1 1v12a1 1 0 001 1h4"/></svg>
						</button>
						<button class="qs-session-btn" onclick={() => sessionAction('Power Off')} aria-label="Power Off">
							<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 3v7"/><path d="M6.3 5.3a7 7 0 100 9.4"/></svg>
						</button>
						<button class="qs-session-btn" onclick={() => sessionAction('Restart')} aria-label="Restart">
							<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 10a6 6 0 1011-4.2"/><path d="M15 3v3h-3"/></svg>
						</button>
						<button class="qs-session-btn" onclick={() => sessionAction('Suspend')} aria-label="Suspend">
							<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 13A7 7 0 0110 4a7 7 0 000 14 7 7 0 007-5z"/></svg>
						</button>
					</div>

					<hr class="qs-hr" />

					<div class="qs-header">Quick Settings</div>

					<div class="qs-stat">
						<svg width="14" height="14" viewBox="0 0 22 12" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
							<rect x="0.6" y="0.6" width="18" height="10.8" rx="2"/>
							<line x1="19.6" y1="4" x2="21.4" y2="4" stroke="currentColor" stroke-width="1.5"/>
							<line x1="19.6" y1="8" x2="21.4" y2="8" stroke="currentColor" stroke-width="1.5"/>
							<rect x="2" y="2" width="15.4" height="8" rx="1" fill="var(--battery-fill, #9ece6a)" stroke="none"/>
						</svg>
						Battery: 98%
					</div>

					<div class="qs-row">
						<label class="qs-label" for="qs-volume">Volume</label>
						<input id="qs-volume" type="range" min="0" max="100" bind:value={volume} class="qs-slider" />
						<span class="qs-val">{volume}</span>
					</div>

					<div class="qs-row">
						<label class="qs-label" for="qs-brightness">Brightness</label>
						<input id="qs-brightness" type="range" min="0" max="100" bind:value={brightness} class="qs-slider" />
						<span class="qs-val">{brightness}</span>
					</div>

					<hr class="qs-hr" />

					<div class="qs-toggle-row">
						<div class="qs-toggle-info">
							<span class="qs-toggle-label">Wi-Fi</span>
							<span class="qs-toggle-sub">HomeNetwork</span>
						</div>
						<button
							class="toggle-pill"
							class:on={wifiOn}
							onclick={() => (wifiOn = !wifiOn)}
							aria-pressed={wifiOn}
							aria-label="Toggle Wi-Fi"
						><span class="toggle-thumb"></span></button>
					</div>

					<div class="qs-toggle-row">
						<span class="qs-toggle-label">Bluetooth</span>
						<button
							class="toggle-pill"
							class:on={bluetoothOn}
							onclick={() => (bluetoothOn = !bluetoothOn)}
							aria-pressed={bluetoothOn}
							aria-label="Toggle Bluetooth"
						><span class="toggle-thumb"></span></button>
					</div>

					<div class="qs-toggle-row">
						<span class="qs-toggle-label">Night Light</span>
						<button
							class="toggle-pill"
							class:on={nightLight}
							onclick={() => (nightLight = !nightLight)}
							aria-pressed={nightLight}
							aria-label="Toggle Night Light"
						><span class="toggle-thumb"></span></button>
					</div>

					<div class="qs-toggle-row">
						<span class="qs-toggle-label">Dark Style</span>
						<button
							class="toggle-pill"
							class:on={darkStyle}
							onclick={() => appSettings.setTheme(darkStyle ? 'light' : 'dark')}
							aria-pressed={darkStyle}
							aria-label="Toggle Dark Style"
						><span class="toggle-thumb"></span></button>
					</div>

					<div class="qs-toggle-row">
						<span class="qs-toggle-label">Aeroplane Mode</span>
						<button
							class="toggle-pill"
							class:on={aeroplaneMode}
							onclick={() => (aeroplaneMode = !aeroplaneMode)}
							aria-pressed={aeroplaneMode}
							aria-label="Toggle Aeroplane Mode"
						><span class="toggle-thumb"></span></button>
					</div>

					<hr class="qs-hr" />

					<div class="qs-row">
						<label class="qs-label" for="qs-power">Power Mode</label>
						<select id="qs-power" bind:value={powerMode} class="qs-select">
							<option value="balanced">Balanced</option>
							<option value="performance">Performance</option>
							<option value="saver">Power Saver</option>
						</select>
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>

{#if toastMsg}
	<div class="toast" role="status" aria-live="polite">{toastMsg}</div>
{/if}

<style>
	.topbar {
		height: 28px;
		background: var(--topbar-bg);
		border-bottom: 1px solid var(--topbar-border);
		display: flex;
		align-items: center;
		padding: 0 6px;
		flex-shrink: 0;
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
		z-index: 10000;
		position: relative;
	}

	.tb-left {
		display: flex;
		align-items: center;
		gap: 6px;
		flex: 1;
		min-width: 0;
	}

	.tb-center {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		gap: 2px;
	}

	.tb-right {
		display: flex;
		align-items: center;
		gap: 2px;
		flex: 1;
		justify-content: flex-end;
	}

	.activities-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 4px;
		border: none;
		background: transparent;
		color: var(--topbar-icon);
		cursor: pointer;
		transition: background 0.15s;
		flex-shrink: 0;
	}
	.activities-btn:hover { background: var(--topbar-hover); }

	.focused-app {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--topbar-text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 160px;
	}

	.clock-btn {
		display: flex;
		align-items: center;
		gap: 5px;
		border: none;
		background: transparent;
		cursor: pointer;
		padding: 2px 8px;
		border-radius: 4px;
		transition: background 0.15s;
		white-space: nowrap;
	}
	.clock-btn:hover { background: var(--topbar-hover); }

	.clock-weekday,
	.clock-daymonth,
	.clock-time {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--topbar-text);
	}

	.tray-btn {
		display: flex;
		align-items: center;
		gap: 3px;
		padding: 2px 6px;
		border: none;
		background: transparent;
		color: var(--topbar-icon);
		cursor: pointer;
		border-radius: 4px;
		font-size: 0.72rem;
		transition: background 0.15s;
		height: 22px;
	}
	.tray-btn:hover { background: var(--topbar-hover); }

	.lessons-badge { color: var(--topbar-icon); }
	.battery-btn { color: var(--topbar-icon); }
	.battery-pct { font-size: 0.72rem; color: var(--topbar-text); font-weight: 500; }

	.panel {
		position: absolute;
		z-index: 10001;
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 10px;
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
		padding: 12px;
	}

	.qs-user-row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
	}

	.qs-avatar {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--accent);
		color: #fff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.85rem;
		font-weight: 700;
		flex-shrink: 0;
	}

	.qs-username {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--text);
	}

	.qs-session-btns {
		display: flex;
		gap: 6px;
		margin-bottom: 2px;
	}

	.qs-session-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 30px;
		border: none;
		background: var(--surface3);
		color: var(--text);
		border-radius: 7px;
		cursor: pointer;
		transition: background 0.1s;
	}
	.qs-session-btn:hover { background: var(--accent); color: #fff; }

	.calendar-popup {
		min-width: 280px;
		top: 28px;
		left: 50%;
		transform: translateX(-50%);
		padding: 16px;
	}

	.cal-header {
		text-align: center;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--text);
		margin-bottom: 10px;
	}

	.cal-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 2px;
	}

	.cal-dow {
		text-align: center;
		font-size: 0.68rem;
		color: var(--text-muted, var(--text));
		opacity: 0.6;
		padding: 2px 0 4px;
		font-weight: 600;
	}

	.cal-day {
		text-align: center;
		font-size: 0.75rem;
		color: var(--text);
		padding: 4px 2px;
		border-radius: 50%;
		min-width: 24px;
		line-height: 1.4;
	}
	.cal-day.cal-today {
		background: var(--accent);
		color: #fff;
		font-weight: 700;
	}
	.cal-day.cal-empty { opacity: 0; }

	.quick-panel {
		min-width: 300px;
		right: 0;
		top: 30px;
	}

	.qs-header {
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--text);
		margin-bottom: 10px;
		opacity: 0.8;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.qs-stat {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.8rem;
		color: var(--text);
		margin-bottom: 10px;
		opacity: 0.85;
	}

	.qs-hr {
		border: none;
		border-top: 1px solid var(--border);
		margin: 10px 0;
	}

	.qs-row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 8px;
	}

	.qs-label {
		font-size: 0.78rem;
		color: var(--text);
		min-width: 72px;
		flex-shrink: 0;
	}

	.qs-slider {
		flex: 1;
		accent-color: var(--accent);
		height: 4px;
		cursor: pointer;
	}

	.qs-val {
		font-size: 0.72rem;
		color: var(--text);
		min-width: 24px;
		text-align: right;
		opacity: 0.7;
	}

	.qs-select {
		flex: 1;
		background: var(--surface3);
		border: 1px solid var(--border);
		color: var(--text);
		border-radius: 6px;
		padding: 3px 6px;
		font-size: 0.78rem;
		cursor: pointer;
	}

	.qs-toggle-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 8px;
	}

	.qs-toggle-info {
		display: flex;
		flex-direction: column;
	}

	.qs-toggle-label {
		font-size: 0.78rem;
		color: var(--text);
	}

	.qs-toggle-sub {
		font-size: 0.68rem;
		color: var(--text);
		opacity: 0.6;
	}

	.toggle-pill {
		width: 40px;
		height: 22px;
		border-radius: 11px;
		border: none;
		background: var(--surface3);
		cursor: pointer;
		position: relative;
		transition: background 0.2s;
		flex-shrink: 0;
		padding: 0;
	}
	.toggle-pill.on { background: var(--accent); }

	.toggle-thumb {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #fff;
		transition: transform 0.2s;
		display: block;
	}
	.toggle-pill.on .toggle-thumb { transform: translateX(18px); }

	.toast {
		position: fixed;
		bottom: 48px;
		left: 50%;
		transform: translateX(-50%);
		background: var(--surface2);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 8px 20px;
		font-size: 0.82rem;
		color: var(--text);
		z-index: 99998;
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
		pointer-events: none;
	}

	.notif-btn {
		position: relative;
	}

	.notif-badge {
		position: absolute;
		top: 1px;
		right: 2px;
		background: #f7768e;
		color: #fff;
		font-size: 0.58rem;
		font-weight: 700;
		border-radius: 7px;
		min-width: 13px;
		height: 13px;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0 2px;
		line-height: 1;
		pointer-events: none;
	}

	.notif-panel-anchor {
		position: absolute;
		right: 0;
		top: 28px;
		z-index: 10001;
	}
</style>
