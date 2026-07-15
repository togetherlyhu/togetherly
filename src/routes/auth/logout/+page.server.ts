import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { destroySession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { setToastCookie } from '$lib/server/services/toast';

export const load: PageServerLoad = async ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE_NAME);

	if (token) {
		await destroySession(token);
	}

	cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
	setToastCookie(cookies, 'logout_success');
	throw redirect(302, '/');
};

export const actions = {
	default: async ({ cookies }) => {
		const token = cookies.get(SESSION_COOKIE_NAME);

		if (token) {
			await destroySession(token);
		}

		cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
		setToastCookie(cookies, 'logout_success');
		throw redirect(302, '/');
	}
} satisfies Actions;
