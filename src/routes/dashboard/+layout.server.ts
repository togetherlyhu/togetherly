import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { hasPlusAccess } from '$lib/server/services/entitlements';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.participant) throw redirect(302, '/auth');
	if (!locals.couple) throw redirect(302, locals.isAdmin ? '/auth/choose' : '/create');

	const hasPlus = await hasPlusAccess(locals.couple.id);

	return {
		isAdmin: locals.isAdmin,
		hasPlus
	};
};
