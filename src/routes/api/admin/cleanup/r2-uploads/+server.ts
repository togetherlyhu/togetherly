import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cleanupStuckR2MultipartUploads } from '$lib/server/services/cleanup';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import { logger } from '$lib/server/services/logging/logger';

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
		const result = await cleanupStuckR2MultipartUploads();
		logger.audit({
			category: 'Upload',
			event: 'Admin cleaned up stuck R2 multipart uploads',
			userId: participant.id,
			metadata: result
		});
		return json(result);
	} catch (error) {
		logger.error({
			category: 'Upload',
			event: 'Admin failed to clean up stuck R2 multipart uploads',
			userId: participant.id,
			metadata: { adminId: participant.id },
			error
		});
		return json({ error: 'Failed to clean up stuck R2 multipart uploads' }, { status: 500 });
	}
};
