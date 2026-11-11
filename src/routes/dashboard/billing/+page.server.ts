import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { participants } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { getCoupleSubscription, getCoupleEntitlements, hasPlusAccess } from '$lib/server/services/entitlements';
import { getSetting } from '$lib/server/config/settings';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const [subscription, entitlement] = await Promise.all([
		getCoupleSubscription(locals.couple.id),
		getCoupleEntitlements(locals.couple.id)
	]);

	const isBillingOwner = !!subscription && subscription.billingOwnerParticipantId === locals.participant.id;

	let billingOwnerName: string | null = null;
	if (subscription) {
		const [owner] = await db
			.select({ name: participants.name, email: participants.email })
			.from(participants)
			.where(eq(participants.id, subscription.billingOwnerParticipantId))
			.limit(1);
		billingOwnerName = owner?.name || owner?.email || null;
	}

	const plus = await hasPlusAccess(locals.couple.id);
	const plusEnabled = await getSetting('plusEnabled');

	return {
		participant: locals.participant,
		couple: locals.couple,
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
					canceledAt: subscription.canceledAt,
					createdAt: subscription.createdAt
				}
			: null,
		entitlement: {
			active: entitlement.active,
			validUntil: entitlement.validUntil
		},
		plusEnabled
	};
};