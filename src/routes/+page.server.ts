import type { PageServerLoad } from './$types';
import { getSetting } from '$lib/server/config/settings';

export const load: PageServerLoad = async ({ locals }) => {
	const plusEnabled = await getSetting('plusEnabled');

	return {
		isAuthenticated: Boolean(locals.participant),
		accountHref: locals.participant ? '/dashboard' : '/auth',
		primaryHref: locals.participant?.coupleId ? '/dashboard' : '/create',
		primaryLabel: locals.participant?.coupleId ? 'Belépés a közös térbe' : 'Létrehozom a terünket',
		plusEnabled
	};
};
