import { sseClient } from '$lib/client/sse';

export interface AdminNotification {
	id: string;
	type: string;
	title: string;
	message: string;
	severity: string;
	route: string | null;
	createdAt: string;
	read: boolean;
}

class AdminNotificationStore {
	unreadCount = $state(0);
	notifications = $state<AdminNotification[]>([]);
	private initialized = false;

	init(): void {
		if (this.initialized) return;
		this.initialized = true;

		sseClient.on('notification', (payload) => {
			const data = payload as Record<string, unknown>;
			const notification: AdminNotification = {
				id: String(data.id ?? crypto.randomUUID()),
				type: String(data.type ?? 'error'),
				title: String(data.title ?? ''),
				message: String(data.message ?? ''),
				severity: String(data.severity ?? 'ERROR'),
				route: (data.route as string) ?? null,
				createdAt: String(data.createdAt ?? new Date().toISOString()),
				read: false
			};

			this.notifications.unshift(notification);
			this.unreadCount++;

			if (typeof document !== 'undefined' && 'Notification' in window) {
				if (Notification.permission === 'granted') {
					if (notification.severity === 'CRITICAL') {
						new Notification(notification.title, {
							body: notification.message,
							icon: '/favicon.png'
						});
					}
				}
			}
		});

		sseClient.on('notification_read', (payload) => {
			const data = payload as Record<string, unknown>;
			const id = String(data.notificationId ?? '');
			const item = this.notifications.find((n) => n.id === id);
			if (item && !item.read) {
				item.read = true;
				this.unreadCount = Math.max(0, this.unreadCount - 1);
			}
		});

		sseClient.on('notification_read_all', () => {
			for (const item of this.notifications) {
				item.read = true;
			}
			this.unreadCount = 0;
		});
	}

	async fetchNotifications(): Promise<void> {
		try {
			const res = await fetch('/api/admin/notifications');
			if (!res.ok) return;
			const data = await res.json();
			this.notifications = data.notifications ?? [];
			this.unreadCount = data.unreadCount ?? 0;
		} catch {
			// Ignore
		}
	}

	async markRead(id: string): Promise<void> {
		try {
			await fetch(`/api/admin/notifications/${id}/read`, { method: 'POST' });
			const item = this.notifications.find((n) => n.id === id);
			if (item && !item.read) {
				item.read = true;
				this.unreadCount = Math.max(0, this.unreadCount - 1);
			}
		} catch {
			// Ignore
		}
	}

	async markAllRead(): Promise<void> {
		try {
			await fetch('/api/admin/notifications/read-all', { method: 'POST' });
			for (const item of this.notifications) {
				item.read = true;
			}
			this.unreadCount = 0;
		} catch {
			// Ignore
		}
	}

	async deleteNotification(id: string): Promise<void> {
		try {
			await fetch(`/api/admin/notifications/${id}`, { method: 'DELETE' });
			const item = this.notifications.find((n) => n.id === id);
			if (item && !item.read) {
				this.unreadCount = Math.max(0, this.unreadCount - 1);
			}
			this.notifications = this.notifications.filter((n) => n.id !== id);
		} catch {
			// Ignore
		}
	}

	requestPermission(): void {
		if (typeof document !== 'undefined' && 'Notification' in window) {
			if (Notification.permission === 'default') {
				Notification.requestPermission();
			}
		}
	}
}

export const adminNotificationStore = new AdminNotificationStore();
