import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { runCleanupJobs } from '$lib/server/services/cleanup';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';

export const POST: RequestHandler = async ({ locals }) => {
	const participant = locals.participant;

	if (!participant || participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(participant.id, participant.role);
	if (!hasPermission(permissions, 'system.view')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	try {
		const result = await runCleanupJobs();
		return json(result);
	} catch {
		return json({ error: 'Cleanup failed' }, { status: 500 });
	}
};
