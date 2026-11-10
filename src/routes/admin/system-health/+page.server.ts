import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';

export const load: PageServerLoad = async ({ locals, fetch }) => {
	requirePermission(locals, 'system.view');

	const res = await fetch('/api/health');
	const health = res.ok ? await res.json() : { status: 'error', checks: {} };

	return { health };
};
