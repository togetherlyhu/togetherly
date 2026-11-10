import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { queryLogs } from '$lib/server/services/logging/queries';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import type { RequestHandler } from '@sveltejs/kit';

function csvEscape(value: unknown): string {
	const text = value === null || value === undefined ? '' : String(value);
	if (/[",\n]/.test(text)) {
		return `"${text.replace(/"/g, '""')}"`;
	}
	return text;
}

export const GET: RequestHandler = async ({ url, cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return new Response('Unauthorized', { status: 401 });

	const result = await validateSession(sessionToken);
	if (!result || result.participant.role !== 'admin') {
		return new Response('Forbidden', { status: 403 });
	}

	const permissions = await getAdminPermissions(result.participant.id, result.participant.role);
	if (!hasPermission(permissions, 'audit.view')) {
		return new Response('Forbidden', { status: 403 });
	}

	const logs = await queryLogs({
		level: url.searchParams.get('level') ?? undefined,
		category: url.searchParams.get('category') ?? undefined,
		source: url.searchParams.get('source') ?? undefined,
		userId: url.searchParams.get('userId') ?? undefined,
		spaceId: url.searchParams.get('spaceId') ?? undefined,
		resolved: url.searchParams.get('resolved') ?? undefined,
		route: url.searchParams.get('route') ?? undefined,
		search: url.searchParams.get('search') ?? undefined,
		limit: 1000
	});

	const header = [
		'id',
		'timestamp',
		'level',
		'category',
		'source',
		'event',
		'message',
		'userId',
		'userName',
		'spaceId',
		'spaceName',
		'route',
		'method',
		'resolved'
	];

	const rows = logs.logs.map((log) =>
		[
			log.id,
			log.timestamp,
			log.level,
			log.category,
			log.source,
			log.event,
			log.message,
			log.userId,
			log.userName,
			log.spaceId,
			log.spaceName,
			log.route,
			log.method,
			log.resolved
		]
			.map(csvEscape)
			.join(',')
	);

	const csv = [header.join(','), ...rows].join('\n');

	return new Response(csv, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': 'attachment; filename="togetherly-audit-logs.csv"'
		}
	});
};
