import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCoupleSubscription, getCoupleEntitlements, hasPlusAccess } from '$lib/server/services/entitlements';
import { db } from '$lib/server/db';
import { participants } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;
	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const [subscription, entitlement] = await Promise.all([
		getCoupleSubscription(couple.id),
		getCoupleEntitlements(couple.id)
	]);

	const isBillingOwner = !!subscription && subscription.billingOwnerParticipantId === participant.id;
	let billingOwnerName: string | null = null;
	if (subscription) {
		const [owner] = await db
			.select({ name: participants.name, email: participants.email })
			.from(participants)
			.where(eq(participants.id, subscription.billingOwnerParticipantId))
			.limit(1);
		billingOwnerName = owner?.name || owner?.email || null;
	}

	const plus = await hasPlusAccess(couple.id);

	return json({
		hasPlus: plus,
		isBillingOwner,
		billingOwnerName,
		subscription: subscription
			? {
					id: subscription.id,
					plan: subscription.plan,
					status: subscription.status,
					currentPeriodStart: subscription.currentPeriodStart,
					currentPeriodEnd: subscription.currentPeriodEnd,
					cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
					canceledAt: subscription.canceledAt
				}
			: null,
		entitlement: {
			active: entitlement.active,
			validUntil: entitlement.validUntil
		}
	});
};