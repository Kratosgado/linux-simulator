const SETTINGS_KEY = 'linux-sim-settings';

class AppSettings {
	theme = $state<'dark' | 'light'>('dark');
	showTips = $state(true);

	constructor() {
		this.load();
	}

	private load() {
		try {
			const raw = localStorage.getItem(SETTINGS_KEY);
			if (!raw) return;
			const data = JSON.parse(raw) as { theme?: string; showTips?: boolean };
			if (data.theme === 'light' || data.theme === 'dark') this.theme = data.theme;
			if (typeof data.showTips === 'boolean') this.showTips = data.showTips;
		} catch { /* ignore */ }
	}

	private save() {
		try {
			localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: this.theme, showTips: this.showTips }));
		} catch { /* ignore */ }
	}

	setTheme(theme: 'dark' | 'light') {
		this.theme = theme;
		document.documentElement.dataset.theme = theme;
		this.save();
	}

	setShowTips(value: boolean) {
		this.showTips = value;
		this.save();
	}

	applyTheme() {
		document.documentElement.dataset.theme = this.theme;
	}
}

export const appSettings = new AppSettings();
