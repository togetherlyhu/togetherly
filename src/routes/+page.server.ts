import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	return {
		isAuthenticated: Boolean(locals.participant),
		accountHref: locals.participant ? '/dashboard' : '/auth',
		primaryHref: locals.participant?.coupleId ? '/dashboard' : '/create',
		primaryLabel: locals.participant?.coupleId ? 'Belépés a közös térbe' : 'Létrehozom a terünket'
	};
};
