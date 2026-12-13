/**
 * A generic list of dismissible notifications ("toasts"). Kept intentionally
 * simple — no queueing library, just a small reactive array.
 */
export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
	id: string;
	variant: ToastVariant;
	message: string;
	duration: number;
}

class ToastStore {
	items = $state<ToastMessage[]>([]);

	push(message: string, options: { variant?: ToastVariant; duration?: number } = {}) {
		const id = crypto.randomUUID();
		const toast: ToastMessage = {
			id,
			message,
			variant: options.variant ?? 'info',
			duration: options.duration ?? 4200
		};
		this.items.push(toast);

		if (typeof window !== 'undefined') {
			setTimeout(() => this.dismiss(id), toast.duration);
		}

		return id;
	}

	success(message: string, duration?: number) {
		return this.push(message, { variant: 'success', duration });
	}

	error(message: string, duration?: number) {
		return this.push(message, { variant: 'error', duration });
	}

	dismiss(id: string) {
		this.items = this.items.filter((item) => item.id !== id);
	}
}

export const toastStore = new ToastStore();
