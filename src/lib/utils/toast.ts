/**
 * Reads the one-shot toast cookie, maps it to a message, shows the toast,
 * and deletes the cookie. Safe to call multiple times (idempotent).
 */
import { toastStore } from '$lib/stores/toast.svelte';
import { TOAST_MESSAGES } from '$lib/config/toasts';

const COOKIE_NAME = 'togetherly_toast';

export function consumeToast() {
	if (typeof document === 'undefined') return;

	const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
	if (!match) return;

	const key = decodeURIComponent(match[1]);
	const config = TOAST_MESSAGES[key];

	if (config) {
		toastStore.push(config.message, { variant: config.variant });
	}

	document.cookie = `${COOKIE_NAME}=; path=/; max-age=0`;
}
