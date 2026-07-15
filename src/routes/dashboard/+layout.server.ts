import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.participant) throw redirect(302, '/auth');
	if (!locals.couple) throw redirect(302, locals.isAdmin ? '/auth/choose' : '/create');

	return {
		isAdmin: locals.isAdmin
	};
};
