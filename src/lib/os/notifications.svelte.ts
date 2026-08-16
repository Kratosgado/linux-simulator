export interface AppNotification {
	id: string;
	title: string;
	body?: string;
	timestamp: number;
	read: boolean;
	icon?: string;
}

class NotificationStore {
	notifications = $state<AppNotification[]>([]);
	private idCounter = 0;

	push(title: string, body?: string, icon?: string): void {
		const n: AppNotification = {
			id: String(++this.idCounter),
			title,
			body,
			timestamp: Date.now(),
			read: false,
			icon
		};
		this.notifications.unshift(n);
		if (this.notifications.length > 50) {
			this.notifications = this.notifications.slice(0, 50);
		}
	}

	markRead(id: string): void {
		const n = this.notifications.find((x) => x.id === id);
		if (n) n.read = true;
	}

	markAllRead(): void {
		for (const n of this.notifications) n.read = true;
	}

	clear(): void {
		this.notifications = [];
	}

	get unreadCount(): number {
		return this.notifications.filter((n) => !n.read).length;
	}
}

export const notifications = new NotificationStore();
