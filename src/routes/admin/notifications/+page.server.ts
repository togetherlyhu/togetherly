import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { adminNotifications, participants, couples } from '$lib/server/db/schema';
import { desc, eq, count } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.isAdmin);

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
		.orderBy(desc(adminNotifications.createdAt));

	const [unreadResult] = await db
		.select({ value: count() })
		.from(adminNotifications)
		.where(eq(adminNotifications.read, 'false'));

	return {
		notifications,
		unreadCount: Number(unreadResult?.value ?? 0)
	};
};
