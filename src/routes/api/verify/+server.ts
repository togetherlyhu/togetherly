import { json } from '@sveltejs/kit';
import { config } from '$lib/server/config/env';

const COOKIE_NAME = 'kb_verified';
const MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export async function POST({ request, cookies }) {
	const { year } = await request.json();

	if (!year || String(year).trim() === '') {
		return json({ ok: false, error: 'Adj meg egy évszámot.' }, { status: 400 });
	}

	const input = String(year).trim();

	if (input === config.people.partnerBirthYear) {
		cookies.set(COOKIE_NAME, '1', {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: MAX_AGE
		});
		return json({ ok: true });
	}

	return json({ ok: false, error: 'Ez nem a helyes válasz. Próbáld újra!' }, { status: 403 });
}
