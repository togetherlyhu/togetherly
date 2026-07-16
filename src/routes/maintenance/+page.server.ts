import { redirect } from '@sveltejs/kit';
import { getSetting } from '$lib/server/config/settings';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	let maintenanceMode = false;
	try {
		maintenanceMode = await getSetting('maintenanceMode');
	} catch {
		// default false
	}

	if (!maintenanceMode) {
		throw redirect(302, '/');
	}
};
