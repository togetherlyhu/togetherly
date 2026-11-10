import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { adminNotifications, participants, couples } from '$lib/server/db/schema';
import { desc, eq, count, and } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'notifications.manage');

	const severityFilter = url.searchParams.get('severity') ?? '';
	const typeFilter = url.searchParams.get('type') ?? '';
	const readFilter = url.searchParams.get('read') ?? '';

	const conditions = [];
	if (severityFilter) conditions.push(eq(adminNotifications.severity, severityFilter));
	if (typeFilter) conditions.push(eq(adminNotifications.type, typeFilter));
	if (readFilter === 'true') conditions.push(eq(adminNotifications.read, 'true'));
	if (readFilter === 'false') conditions.push(eq(adminNotifications.read, 'false'));

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const notifications = await db
		.select({
			id: adminNotifications.id,
			type: adminNotifications.type,
			logId: adminNotifications.logId,
			title: adminNotifications.title,
			message: adminNotifications.message,
			severity: adminNotifications.severity,
			userId: adminNotifications.userId,
			spaceId: adminNotifications.spaceId,
			route: adminNotifications.route,
			read: adminNotifications.read,
			readAt: adminNotifications.readAt,
			createdAt: adminNotifications.createdAt,
			userName: participants.name,
			spaceName: couples.displayName
		})
		.from(adminNotifications)
		.leftJoin(participants, eq(adminNotifications.userId, participants.id))
		.leftJoin(couples, eq(adminNotifications.spaceId, couples.id))
		.where(whereClause)
		.orderBy(desc(adminNotifications.createdAt));

	const [unreadResult] = await db
		.select({ value: count() })
		.from(adminNotifications)
		.where(eq(adminNotifications.read, 'false'));

	const types = await db.selectDistinct({ type: adminNotifications.type }).from(adminNotifications);

	return {
		notifications,
		unreadCount: Number(unreadResult?.value ?? 0),
		filters: { severity: severityFilter, type: typeFilter, read: readFilter },
		types: types.map((t) => t.type)
	};
};
