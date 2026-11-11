import { json } from '@sveltejs/kit';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { deleteNotification } from '$lib/server/services/logging/dispatcher';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import type { RequestHandler } from '@sveltejs/kit';

export const DELETE: RequestHandler = async ({ params, cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return json({ error: 'Unauthorized' }, { status: 401 });

	const sessionResult = await validateSession(sessionToken);
	if (!sessionResult || sessionResult.participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(
		sessionResult.participant.id,
		sessionResult.participant.role
	);
	if (!hasPermission(permissions, 'notifications.manage')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const notificationId = params.notificationId;
	if (!notificationId) return json({ error: 'Notification ID is required' }, { status: 400 });

	const deletionResult = await deleteNotification(notificationId);
	return json({ ok: true, ...deletionResult });
};
