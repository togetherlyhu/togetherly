import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.participant) {
		if (locals.participant.coupleId) throw redirect(302, '/dashboard');
		throw redirect(302, '/create');
	}
};
