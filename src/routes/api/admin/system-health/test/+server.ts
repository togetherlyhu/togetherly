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

const testNames: Record<ServiceTest, string> = {
	email: 'email delivery',
	r2: 'R2 bucket access',
	postgres: 'PostgreSQL query'
};

function formatAuditMessage(requestDetails: unknown, response: unknown): string {
	const details = JSON.stringify({ request: requestDetails, response }, null, 2);
	return `Connectivity test details:\n${details
		.split('\n')
		.map((line) => `  ${line}`)
		.join('\n')}`;
}

export const POST: RequestHandler = async ({ locals, request }) => {
	const participant = locals.participant;

	if (!participant || participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(participant.id, participant.role);
	if (!hasPermission(permissions, 'system.view')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	let body: { service?: unknown; recipientEmail?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const service = body.service;
	if (typeof service !== 'string' || !tests.includes(service as ServiceTest)) {
		return json({ error: 'service must be email, r2, or postgres' }, { status: 400 });
	}

	const recipientEmail =
		typeof body.recipientEmail === 'string' ? body.recipientEmail.trim() : undefined;
	if (
		service === 'email' &&
		(!recipientEmail ||
			recipientEmail.length > 254 ||
			!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail))
	) {
		return json({ error: 'Érvényes címzett email-cím szükséges.' }, { status: 400 });
	}

	const route = new URL(request.url).pathname;
	const requestDetails = {
		method: request.method,
		route,
		body: { service, ...(service === 'email' ? { recipientEmail } : {}) },
		test:
			service === 'email'
				? { action: 'send test email', recipientEmail }
				: service === 'r2'
					? { action: 'HeadBucket', bucket: BUCKET }
					: { action: 'SELECT 1' }
	};

	try {
		let serviceResponse: Record<string, unknown>;
		switch (service as ServiceTest) {
			case 'email':
				if (!recipientEmail) {
					return json({ error: 'Érvényes címzett email-cím szükséges.' }, { status: 400 });
				}
				serviceResponse = await sendTestEmail(recipientEmail);
				break;
			case 'r2':
				{
					const result = await r2.send(new HeadBucketCommand({ Bucket: BUCKET }));
					serviceResponse = {
						httpStatus: result.$metadata.httpStatusCode,
						requestId: result.$metadata.requestId
					};
				}
				break;
			case 'postgres':
				{
					const result = await pool.query('SELECT 1');
					serviceResponse = { command: result.command, rowCount: result.rowCount };
				}
				break;
		}

		const response = {
			status: 200,
			body: { success: true },
			service: serviceResponse
		};
		logger.audit({
			category: 'System',
			event: `Admin ran ${testNames[service as ServiceTest]} test`,
			message: formatAuditMessage(requestDetails, response),
			userId: participant.id,
			route,
			method: request.method,
			metadata: {
				service,
				adminId: participant.id,
				request: requestDetails,
				response
			}
		});

		return json({ success: true });
	} catch (error) {
		const response = {
			status: 502,
			body: { error: `The ${service} connectivity test failed` }
		};
		logger.audit({
			category: 'System',
			event: `Admin ${testNames[service as ServiceTest]} test failed`,
			message: formatAuditMessage(requestDetails, response),
			userId: participant.id,
			route,
			method: request.method,
			metadata: {
				service,
				adminId: participant.id,
				request: requestDetails,
				response
			}
		});
		logger.error({
			category: 'System',
			event: `Admin ${testNames[service as ServiceTest]} test failed`,
			userId: participant.id,
			route,
			method: request.method,
			metadata: {
				service,
				adminId: participant.id,
				request: requestDetails,
				response
			},
			error
		});
		return json(response.body, { status: response.status });
	}
};
