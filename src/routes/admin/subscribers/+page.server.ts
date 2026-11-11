import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { subscriptions, participants, couples } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'users.view');

	const rows = await db
		.select({
			id: subscriptions.id,
			coupleId: subscriptions.coupleId,
			plan: subscriptions.plan,
			status: subscriptions.status,
			currentPeriodEnd: subscriptions.currentPeriodEnd,
			cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
			canceledAt: subscriptions.canceledAt,
			createdAt: subscriptions.createdAt,
			ownerName: participants.name,
			ownerEmail: participants.email,
			ownerId: participants.id,
			coupleName: couples.displayName
		})
		.from(subscriptions)
		.leftJoin(participants, eq(subscriptions.billingOwnerParticipantId, participants.id))
		.leftJoin(couples, eq(subscriptions.coupleId, couples.id))
		.orderBy(desc(subscriptions.createdAt));

	return { subscriptions: rows };
};