const SESSION_PASSWORD = 'student';

class SessionStore {
	locked = $state(false);
	lockInput = $state('');
	lockError = $state(false);
	firstRun = $state(!localStorage.getItem('linux-sim-seen'));

	lock(): void {
		this.locked = true;
		this.lockInput = '';
		this.lockError = false;
	}

	unlock(): boolean {
		if (this.lockInput === SESSION_PASSWORD) {
			this.locked = false;
			this.lockError = false;
			return true;
		}
		this.lockError = true;
		this.lockInput = '';
		return false;
	}

	dismissFirstRun(): void {
		this.firstRun = false;
		try { localStorage.setItem('linux-sim-seen', '1'); } catch { /* ignore */ }
	}
}

export const sessionStore = new SessionStore();
