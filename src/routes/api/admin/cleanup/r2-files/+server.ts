import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import { logger } from '$lib/server/services/logging/logger';
import { syncCompletedFilesWithR2 } from '$lib/server/services/cleanup';

export const POST: RequestHandler = async ({ locals, request }) => {
	const participant = locals.participant;

	if (!participant || participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(participant.id, participant.role);
	if (!hasPermission(permissions, 'system.view')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	let body: { confirm?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	if (body.confirm !== true) {
		return json({ error: 'Explicit confirmation is required' }, { status: 400 });
	}

	try {
		const result = await syncCompletedFilesWithR2();
		logger.audit({
			category: 'Storage',
			event: 'Admin synchronized database files with R2',
			userId: participant.id,
			metadata: result
		});
		return json(result);
	} catch (error) {
		logger.error({
			category: 'Storage',
			event: 'Admin failed to synchronize database files with R2',
			userId: participant.id,
			metadata: { adminId: participant.id },
			error
		});
		return json({ error: 'Failed to synchronize database files with R2' }, { status: 500 });
	}
};
