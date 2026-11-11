import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { HeadBucketCommand } from '@aws-sdk/client-s3';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import { pool } from '$lib/server/db';
import { BUCKET, r2 } from '$lib/server/services/r2';
import { sendTestEmail } from '$lib/server/services/email';
import { logger } from '$lib/server/services/logging/logger';

const tests = ['email', 'r2', 'postgres'] as const;
type ServiceTest = (typeof tests)[number];

export const POST: RequestHandler = async ({ locals, request }) => {
	const participant = locals.participant;

	if (!participant || participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(participant.id, participant.role);
	if (!hasPermission(permissions, 'system.view')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	let body: { service?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const service = body.service;
	if (typeof service !== 'string' || !tests.includes(service as ServiceTest)) {
		return json({ error: 'service must be email, r2, or postgres' }, { status: 400 });
	}

	try {
		switch (service as ServiceTest) {
			case 'email':
				await sendTestEmail(participant.email);
				break;
			case 'r2':
				await r2.send(new HeadBucketCommand({ Bucket: BUCKET }));
				break;
			case 'postgres':
				await pool.query('SELECT 1');
				break;
		}

		logger.audit({
			category: 'System',
			event: 'Admin ran service connectivity test',
			userId: participant.id,
			metadata: { service, adminId: participant.id }
		});

		return json({ success: true });
	} catch (error) {
		logger.error({
			category: 'System',
			event: 'Admin service connectivity test failed',
			userId: participant.id,
			metadata: { service, adminId: participant.id },
			error
		});
		return json({ error: `The ${service} connectivity test failed` }, { status: 502 });
	}
};
