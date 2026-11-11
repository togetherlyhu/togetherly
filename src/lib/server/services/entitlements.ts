import { db } from '../db';
import { subscriptions, coupleEntitlements } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { logger } from './logging/logger';

const PLUS_ENTITLEMENT = 'plus';
const GRACE_PERIOD_MS = 7 * 24 * 60 * 60 * 1000;

export interface EntitlementState {
	active: boolean;
	validFrom: Date | null;
	validUntil: Date | null;
	sourceSubscriptionId: string | null;
}

function computeFromSubscription(sub: typeof subscriptions.$inferSelect | null): EntitlementState {
	if (!sub) {
		return { active: false, validFrom: null, validUntil: null, sourceSubscriptionId: null };
	}
	const now = new Date();
	const periodEnd = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : null;
	let active = false;
	let validUntil: Date | null = periodEnd;

	switch (sub.status) {
		case 'active':
		case 'trialing':
			active = true;
			break;
		case 'past_due': {
			const until = periodEnd ? new Date(periodEnd.getTime() + GRACE_PERIOD_MS) : new Date(now.getTime() + GRACE_PERIOD_MS);
			active = now <= until;
			validUntil = until;
			break;
		}
		case 'canceled':
			if (sub.cancelAtPeriodEnd && periodEnd && now <= periodEnd) {
				active = true;
				validUntil = periodEnd;
			} else {
				active = false;
			}
			break;
		default:
			active = false;
	}

	if (active && validUntil && validUntil < now) active = false;

	return {
		active,
		validFrom: sub.currentPeriodStart ? new Date(sub.currentPeriodStart) : new Date(sub.createdAt),
		validUntil,
		sourceSubscriptionId: sub.id
	};
}

export async function getCoupleSubscription(coupleId: string) {
	const [sub] = await db
		.select()
		.from(subscriptions)
		.where(eq(subscriptions.coupleId, coupleId))
		.orderBy(desc(subscriptions.createdAt))
		.limit(1);
	return sub ?? null;
}

export async function syncCoupleEntitlements(coupleId: string): Promise<EntitlementState> {
	const sub = await getCoupleSubscription(coupleId);
	const state = computeFromSubscription(sub);

	await db
		.insert(coupleEntitlements)
		.values({
			coupleId,
			entitlementType: PLUS_ENTITLEMENT,
			active: state.active,
			sourceSubscriptionId: state.sourceSubscriptionId,
			validFrom: state.validFrom,
			validUntil: state.validUntil
		})
		.onConflictDoUpdate({
			target: [coupleEntitlements.coupleId, coupleEntitlements.entitlementType],
			set: {
				active: state.active,
				sourceSubscriptionId: state.sourceSubscriptionId,
				validFrom: state.validFrom,
				validUntil: state.validUntil,
				updatedAt: new Date()
			}
		});

	logger.info({
		category: 'Payment',
		event: 'Couple entitlements synchronized',
		metadata: { coupleId, active: state.active, validUntil: state.validUntil }
	});

	return state;
}

export async function getCoupleEntitlements(coupleId: string): Promise<EntitlementState> {
	const [ent] = await db
		.select()
		.from(coupleEntitlements)
		.where(and(eq(coupleEntitlements.coupleId, coupleId), eq(coupleEntitlements.entitlementType, PLUS_ENTITLEMENT)))
		.limit(1);

	if (!ent) {
		// Lazy sync
		return syncCoupleEntitlements(coupleId);
	}

	const now = new Date();
	let active = ent.active;
	if (ent.validUntil && new Date(ent.validUntil) < now) active = false;

	return {
		active,
		validFrom: ent.validFrom ? new Date(ent.validFrom) : null,
		validUntil: ent.validUntil ? new Date(ent.validUntil) : null,
		sourceSubscriptionId: ent.sourceSubscriptionId
	};
}

export async function hasPlusAccess(coupleId: string | null | undefined): Promise<boolean> {
	if (!coupleId) return false;
	const state = await getCoupleEntitlements(coupleId);
	return state.active;
}

const FEATURE_LIMITS: Record<string, { free: number; plus: number }> = {
	storageGb: { free: 0.5, plus: 5 }
};

export async function canAccessFeature(coupleId: string | null | undefined, feature: string): Promise<boolean> {
	// Base features are always available; Plus-gated features require access.
	const plusOnly = new Set([
		'premiumThemes',
		'enhancedMemories',
		'bucketLists',
		'calendarIntegrations',
		'relationshipTimeline',
		'relationshipRecaps',
		'surpriseMode',
		'aiDateAssistant',
		'export',
		'supporterBadge'
	]);
	if (!plusOnly.has(feature)) return true;
	return hasPlusAccess(coupleId);
}

export function getFeatureLimit(coupleId: string | null | undefined, feature: string, hasPlus: boolean): number {
	const limits = FEATURE_LIMITS[feature];
	if (!limits) return 0;
	return hasPlus ? limits.plus : limits.free;
}

export const PLUS_FEATURES = [
	'premiumThemes',
	'enhancedMemories',
	'bucketLists',
	'calendarIntegrations',
	'relationshipTimeline',
	'relationshipRecaps',
	'surpriseMode',
	'aiDateAssistant',
	'export',
	'supporterBadge'
] as const;
