import type { ChangelogEntryRecord } from '$lib/server/db/schema';

class ChangelogNotificationStore {
	unreadCount = $state(0);
	latestEntry = $state<(ChangelogEntryRecord & { renderedContent?: string | null }) | null>(null);
	showPopup = $state(false);
	initialized = $state(false);

	async init(participantId?: string) {
		if (this.initialized || !participantId) return;
		this.initialized = true;

		try {
			const res = await fetch('/api/changelog/notification-status');
			if (!res.ok) return;
			const data = await res.json();
			this.unreadCount = data.unreadCount ?? 0;
			this.latestEntry = data.latestEntry ?? null;

			const dismissed = localStorage.getItem('togetherly:changelog-popup-dismissed');
			if (dismissed === 'permanent') {
				this.showPopup = false;
			} else {
				this.showPopup = data.shouldShowPopup ?? false;
			}
		} catch {
			// Ignore
		}
	}

	async markAsRead(entryId: string) {
		try {
			await fetch('/api/changelog/read', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ entryId })
			});
			this.unreadCount = Math.max(0, this.unreadCount - 1);
		} catch {
			// Ignore
		}
	}

	dismissPopup() {
		this.showPopup = false;
		try {
			localStorage.setItem('togetherly:changelog-popup-dismissed', 'true');
		} catch {
			// Ignore
		}
	}

	permanentlyDismissPopup() {
		this.showPopup = false;
		try {
			localStorage.setItem('togetherly:changelog-popup-dismissed', 'permanent');
		} catch {
			// Ignore
		}
	}
}

export const changelogNotificationStore = new ChangelogNotificationStore();
