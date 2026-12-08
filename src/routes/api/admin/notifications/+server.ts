import { json } from '@sveltejs/kit';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { deleteAllNotifications } from '$lib/server/services/logging/dispatcher';
import { db } from '$lib/server/db';
import { adminNotifications } from '$lib/server/db/schema';
import { desc, eq, count } from 'drizzle-orm';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import type { RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return json({ error: 'Unauthorized' }, { status: 401 });

	const result = await validateSession(sessionToken);
	if (!result || result.participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(result.participant.id, result.participant.role);
	if (!hasPermission(permissions, 'notifications.manage')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const notifications = await db
		.select()
		.from(adminNotifications)
		.orderBy(desc(adminNotifications.createdAt))
		.limit(100);

	const [unreadResult] = await db
		.select({ value: count() })
		.from(adminNotifications)
		.where(eq(adminNotifications.read, 'false'));

	return json({
		notifications,
		unreadCount: Number(unreadResult?.value ?? 0)
	});
};

export const DELETE: RequestHandler = async ({ cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return json({ error: 'Unauthorized' }, { status: 401 });

	const result = await validateSession(sessionToken);
	if (!result || result.participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(result.participant.id, result.participant.role);
	if (!hasPermission(permissions, 'notifications.manage')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const deletionResult = await deleteAllNotifications();
	return json({ ok: true, ...deletionResult });
};
