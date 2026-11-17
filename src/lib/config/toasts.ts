/**
 * Client-side mapping from toast cookie keys to display messages.
 * Only known keys produce a toast — no free-text enters the system.
 */
import type { ToastVariant } from '$lib/stores/toast.svelte';

interface ToastConfig {
	message: string;
	variant: ToastVariant;
}

export const TOAST_MESSAGES: Record<string, ToastConfig> = {
	couple_created: { message: 'Közös tér létrehozva!', variant: 'success' },
	name_updated: { message: 'Tér neve frissítve.', variant: 'success' },
	memory_created: { message: 'Emlék sikeresen létrehozva.', variant: 'success' },
	memory_updated: { message: 'Emlék sikeresen frissítve.', variant: 'success' },
	memory_deleted: { message: 'Emlék törölve.', variant: 'success' },
	status_updated: { message: 'Státusz frissítve.', variant: 'success' },
	login_success: { message: 'Sikeres bejelentkezés!', variant: 'success' },
	logout_success: { message: 'Sikeres kijelentkezés.', variant: 'success' },
	auth_error: { message: 'Valami hiba történt. Próbáld újra.', variant: 'error' },
	invalid_email: { message: 'Kérjük, adj meg egy érvényes email címet.', variant: 'error' },
	rate_limited: { message: 'Túl sok próbálkozás. Kérjük, várj 15 percet.', variant: 'error' },
	resend_success: { message: 'Új kód elküldve!', variant: 'success' },
	date_updated: { message: 'Randi frissítve.', variant: 'success' },
	date_deleted: { message: 'Randi törölve.', variant: 'success' },
	setting_updated: { message: 'Beállítások elmentve.', variant: 'success' },
	admin_action_error: { message: 'Hiba történt az admin művelet során.', variant: 'error' },
	maintenance_blocked: {
		message: 'Az oldal karbantartás alatt áll. Csak a rendszergazdák tudnak bejelentkezni.',
		variant: 'error'
	},
	registration_paused: {
		message:
			'Az új regisztrációk jelenleg szünetelnek. Csak a meglévő felhasználók tudnak bejelentkezni.',
		variant: 'error'
	},
	changelog_created: { message: 'Naplóbejegyzés létrehozva.', variant: 'success' },
	changelog_updated: { message: 'Naplóbejegyzés frissítve.', variant: 'success' },
	changelog_deleted: { message: 'Naplóbejegyzés törölve.', variant: 'success' },
	changelog_published: { message: 'Naplóbejegyzés publikálva.', variant: 'success' },
	changelog_duplicated: { message: 'Naplóbejegyzés duplikálva.', variant: 'success' },
	couple_name_updated: { message: 'Pár neve frissítve.', variant: 'success' },
	avatar_updated: { message: 'Profilkép frissítve.', variant: 'success' },
	banner_updated: { message: 'Banner frissítve.', variant: 'success' },
	banner_removed: { message: 'Banner eltávolítva.', variant: 'success' }
};
