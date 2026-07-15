import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant) throw redirect(302, '/auth');
	if (locals.couple) throw redirect(302, '/dashboard');
	if (!locals.isAdmin) throw redirect(302, '/create');
};
