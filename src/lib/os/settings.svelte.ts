const SETTINGS_KEY = 'linux-sim-settings';

class AppSettings {
	theme = $state<'dark' | 'light'>('dark');
	showTips = $state(true);
	soundsEnabled = $state(false);
	terminalBell = $state(false);
	wallpaper = $state<string>('url(/wallpaper.svg) center / cover no-repeat');

	constructor() {
		this.load();
		document.documentElement.style.setProperty('--desktop-bg', this.wallpaper);
	}

	private load() {
		try {
			const raw = localStorage.getItem(SETTINGS_KEY);
			if (!raw) return;
			const data = JSON.parse(raw) as {
				theme?: string;
				showTips?: boolean;
				soundsEnabled?: boolean;
				terminalBell?: boolean;
				wallpaper?: string;
			};
			if (data.theme === 'light' || data.theme === 'dark') this.theme = data.theme;
			if (typeof data.showTips === 'boolean') this.showTips = data.showTips;
			if (typeof data.soundsEnabled === 'boolean') this.soundsEnabled = data.soundsEnabled;
			if (typeof data.terminalBell === 'boolean') this.terminalBell = data.terminalBell;
			if (typeof data.wallpaper === 'string' && data.wallpaper) this.wallpaper = data.wallpaper;
		} catch { /* ignore */ }
	}

	private save() {
		try {
			localStorage.setItem(
				SETTINGS_KEY,
				JSON.stringify({
					theme: this.theme,
					showTips: this.showTips,
					soundsEnabled: this.soundsEnabled,
					terminalBell: this.terminalBell,
					wallpaper: this.wallpaper
				})
			);
		} catch { /* ignore */ }
	}

	setTheme(theme: 'dark' | 'light') {
		this.theme = theme;
		document.documentElement.dataset.theme = theme;
		this.save();
	}

	setWallpaper(value: string) {
		this.wallpaper = value;
		document.documentElement.style.setProperty('--desktop-bg', value);
		this.save();
	}

	setShowTips(value: boolean) {
		this.showTips = value;
		this.save();
	}

	setSoundsEnabled(value: boolean) {
		this.soundsEnabled = value;
		this.save();
	}

	setTerminalBell(value: boolean) {
		this.terminalBell = value;
		this.save();
	}

	applyTheme() {
		document.documentElement.dataset.theme = this.theme;
	}

	playSound(type: 'notification' | 'bell' | 'window-open' | 'window-close'): void {
		if (!this.soundsEnabled) return;
		if (type === 'bell' && !this.terminalBell) return;
		try {
			const ctx = new AudioContext();
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.connect(gain);
			gain.connect(ctx.destination);
			const freqs: Record<string, number> = {
				notification: 880,
				bell: 440,
				'window-open': 660,
				'window-close': 330
			};
			osc.frequency.value = freqs[type] ?? 440;
			osc.type = 'sine';
			gain.gain.setValueAtTime(0.1, ctx.currentTime);
			gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
			osc.start();
			osc.stop(ctx.currentTime + 0.3);
		} catch { /* ignore if audio context fails */ }
	}
}

export const appSettings = new AppSettings();
