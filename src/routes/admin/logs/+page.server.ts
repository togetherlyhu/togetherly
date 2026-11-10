import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import type { RequestEvent } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/services/admin';
import {
	queryLogs,
	getLogById,
	getRelatedLogs,
	type LogRow
} from '$lib/server/services/logging/queries';
import { resolveLog } from '$lib/server/services/logging/dispatcher';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'audit.view');

	const level = url.searchParams.get('level') ?? undefined;
	const category = url.searchParams.get('category') ?? undefined;
	const source = url.searchParams.get('source') ?? undefined;
	const userId = url.searchParams.get('userId') ?? undefined;
	const spaceId = url.searchParams.get('spaceId') ?? undefined;
	const resolved = url.searchParams.get('resolved') ?? undefined;
	const route = url.searchParams.get('route') ?? undefined;
	const search = url.searchParams.get('search') ?? undefined;
	const cursor = url.searchParams.get('cursor') ?? undefined;
	const logId = url.searchParams.get('logId') ?? undefined;

	const result = await queryLogs({
		level,
		category,
		source,
		userId,
		spaceId,
		resolved,
		route,
		search,
		cursor
	});

	let selectedLog: LogRow | null = null;
	let relatedLogs: LogRow[] = [];

	if (logId) {
		selectedLog = await getLogById(logId);
		if (selectedLog?.requestId) {
			relatedLogs = await getRelatedLogs(selectedLog.requestId, logId);
		}
	}

	return {
		logs: result.logs,
		hasMore: result.hasMore,
		nextCursor: result.nextCursor,
		selectedLog,
		relatedLogs,
		filters: { level, category, source, userId, spaceId, resolved, route, search }
	};
};

export const actions = {
	resolveLog: async ({ request, locals }: RequestEvent) => {
		requirePermission(locals, 'audit.view');

		const formData = await request.formData();
		const logId = formData.get('logId')?.toString();
		if (!logId) return fail(400, { error: 'Hiányzó napló azonosító.' });

		const log = await getLogById(logId);
		if (!log) return fail(404, { error: 'Napló nem található.' });

		const RESOLVABLE_LEVELS = new Set(['WARNING', 'ERROR', 'CRITICAL']);
		if (!RESOLVABLE_LEVELS.has(log.level)) {
			return fail(400, { error: 'Ez a naplószint nem megoldható.' });
		}

		await resolveLog(logId, locals.participant!.id);

		logger.audit({
			category: 'Admin',
			event: 'Log resolved',
			userId: locals.participant!.id,
			metadata: { logId }
		});

		return { success: true };
	}
} satisfies Actions;
