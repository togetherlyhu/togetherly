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
	private deletedNotificationIds = new Set<string>();
	private unreadDeletionDelta = 0;
	private deleteAllVersion = 0;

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

		sseClient.on('notification_deleted', (payload) => {
			const id = String(payload.notificationId ?? '');
			this.removeDeletedNotification(id, payload.wasUnread === true);
		});

		sseClient.on('notification_deleted_all', () => {
			for (const notification of this.notifications) {
				this.deletedNotificationIds.add(notification.id);
			}
			this.notifications = [];
			this.unreadCount = 0;
			this.unreadDeletionDelta = 0;
			this.deleteAllVersion++;
		});
	}

	async fetchNotifications(): Promise<void> {
		const deletionDeltaAtRequest = this.unreadDeletionDelta;
		const deleteAllVersionAtRequest = this.deleteAllVersion;
		try {
			const res = await fetch('/api/admin/notifications');
			if (!res.ok) return;
			const data = await res.json();
			if (this.deleteAllVersion !== deleteAllVersionAtRequest) return;
			this.notifications = (data.notifications ?? []).filter(
				(notification: AdminNotification) => !this.deletedNotificationIds.has(notification.id)
			);
			this.unreadCount = Math.max(
				0,
				(data.unreadCount ?? 0) + this.unreadDeletionDelta - deletionDeltaAtRequest
			);
		} catch {
			// Ignore
		}
	}

	async markRead(id: string): Promise<boolean> {
		try {
			const response = await fetch(`/api/admin/notifications/${id}/read`, { method: 'POST' });
			if (!response.ok) return false;
			const item = this.notifications.find((n) => n.id === id);
			if (item && !item.read) {
				item.read = true;
				this.unreadCount = Math.max(0, this.unreadCount - 1);
			}
			return true;
		} catch {
			return false;
		}
	}

	async markAllRead(): Promise<boolean> {
		try {
			const response = await fetch('/api/admin/notifications/read-all', { method: 'POST' });
			if (!response.ok) return false;
			for (const item of this.notifications) {
				item.read = true;
			}
			this.unreadCount = 0;
			return true;
		} catch {
			return false;
		}
	}

	async deleteNotification(id: string): Promise<boolean> {
		try {
			const response = await fetch(`/api/admin/notifications/${id}`, { method: 'DELETE' });
			if (!response.ok) return false;
			const result = (await response.json()) as { wasUnread?: boolean };
			this.removeDeletedNotification(id, result.wasUnread === true);
			return true;
		} catch {
			return false;
		}
	}

	async deleteAllNotifications(): Promise<boolean> {
		try {
			const response = await fetch('/api/admin/notifications', { method: 'DELETE' });
			if (!response.ok) return false;
			for (const notification of this.notifications) {
				this.deletedNotificationIds.add(notification.id);
			}
			this.notifications = [];
			this.unreadCount = 0;
			this.unreadDeletionDelta = 0;
			this.deleteAllVersion++;
			return true;
		} catch {
			return false;
		}
	}

	private removeDeletedNotification(id: string, wasUnread: boolean): void {
		if (!id || this.deletedNotificationIds.has(id)) return;
		this.deletedNotificationIds.add(id);

		const item = this.notifications.find((notification) => notification.id === id);
		if (wasUnread || (item && !item.read)) {
			this.unreadCount = Math.max(0, this.unreadCount - 1);
			this.unreadDeletionDelta--;
		}
		this.notifications = this.notifications.filter((notification) => notification.id !== id);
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
