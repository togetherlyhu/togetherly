/**
 * Server-side helper for setting a one-shot toast cookie.
 *
 * The server writes a known toast *key* (never free-text) into a short-lived
 * cookie before redirecting.  The client reads it on mount, maps the key to a
 * user-facing message, shows the toast, and deletes the cookie.
 */
import type { Cookies } from '@sveltejs/kit';

export type ToastKey =
	| 'couple_created'
	| 'name_updated'
	| 'memory_created'
	| 'memory_updated'
	| 'memory_deleted'
	| 'status_updated'
	| 'login_success'
	| 'logout_success'
	| 'auth_error'
	| 'invalid_email'
	| 'rate_limited'
	| 'resend_success'
	| 'date_updated'
	| 'date_deleted'
	| 'setting_updated'
	| 'admin_action_error'
	| 'maintenance_blocked'
	| 'registration_paused'
	| 'changelog_created'
	| 'changelog_updated'
	| 'changelog_deleted'
	| 'changelog_published'
	| 'changelog_duplicated'
	| 'couple_name_updated'
	| 'avatar_updated'
	| 'banner_updated'
	| 'banner_removed';

export const TOAST_COOKIE = 'togetherly_toast';

export function setToastCookie(cookies: Cookies, key: ToastKey) {
	cookies.set(TOAST_COOKIE, key, {
		path: '/',
		httpOnly: false,
		sameSite: 'lax',
		maxAge: 30
	});
}
