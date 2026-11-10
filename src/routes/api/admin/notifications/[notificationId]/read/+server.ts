import { json } from '@sveltejs/kit';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { markNotificationRead } from '$lib/server/services/logging/dispatcher';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ params, cookies }) => {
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

	await markNotificationRead(params.notificationId as string);
	return json({ ok: true });
};
