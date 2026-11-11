import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { participants, couples, files } from '$lib/server/db/schema';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { logger } from '$lib/server/services/logging/logger';
import { setToastCookie } from '$lib/server/services/toast';
import { getCoupleSubscription, hasPlusAccess } from '$lib/server/services/entitlements';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const [participant] = await db
		.select({ id: participants.id, name: participants.name, email: participants.email })
		.from(participants)
		.where(eq(participants.id, locals.participant.id))
		.limit(1);

	const [couple] = await db
		.select({ id: couples.id, name: couples.name, displayName: couples.displayName })
		.from(couples)
		.where(eq(couples.id, locals.couple.id))
		.limit(1);

	const otherParticipants = await db
		.select({ id: participants.id, name: participants.name })
		.from(participants)
		.where(and(eq(participants.coupleId, locals.couple.id)));

	const partnerParticipants = otherParticipants.filter((p) => p.id !== locals.participant!.id);

	// Fetch current participant's avatar
	const [avatarFile] = await db
		.select({ id: files.id })
		.from(files)
		.where(
			and(
				eq(files.coupleId, locals.couple.id),
				eq(files.entityType, 'avatar'),
				eq(files.avatarOf, locals.participant.id),
				isNull(files.deletedAt),
				eq(files.uploadStatus, 'completed')
			)
		)
		.orderBy(desc(files.createdAt))
		.limit(1);

	// Fetch partner's avatar
	const partnerAvatars: Record<string, string> = {};
	for (const p of partnerParticipants) {
		const [partnerAvatar] = await db
			.select({ id: files.id })
			.from(files)
			.where(
				and(
					eq(files.coupleId, locals.couple.id),
					eq(files.entityType, 'avatar'),
					eq(files.avatarOf, p.id),
					isNull(files.deletedAt),
					eq(files.uploadStatus, 'completed')
				)
			)
			.orderBy(desc(files.createdAt))
			.limit(1);
		if (partnerAvatar) partnerAvatars[p.id] = partnerAvatar.id;
	}

	const [bannerFile] = await db
		.select({ id: files.id })
		.from(files)
		.where(
			and(
				eq(files.coupleId, locals.couple.id),
				eq(files.entityType, 'couple_banner'),
				isNull(files.deletedAt),
				eq(files.uploadStatus, 'completed')
			)
		)
		.orderBy(desc(files.createdAt))
		.limit(1);

	const [subscription, plus] = await Promise.all([
		getCoupleSubscription(locals.couple.id),
		hasPlusAccess(locals.couple.id)
	]);

	let billingOwnerName: string | null = null;
	if (subscription) {
		const [owner] = await db
			.select({ name: participants.name, email: participants.email })
			.from(participants)
			.where(eq(participants.id, subscription.billingOwnerParticipantId))
			.limit(1);
		billingOwnerName = owner?.name || owner?.email || null;
	}

	return {
		participant,
		couple,
		avatarFileId: avatarFile?.id ?? null,
		partnerParticipants: partnerParticipants.map((p) => ({
			...p,
			avatarFileId: partnerAvatars[p.id] || null
		})),
		bannerFileId: bannerFile?.id ?? null,
		plus: {
			hasPlus: plus,
			plan: subscription?.plan ?? null,
			status: subscription?.status ?? null,
			currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
			cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
			createdAt: subscription?.createdAt ?? null,
			isBillingOwner: !!subscription && subscription.billingOwnerParticipantId === locals.participant.id,
			billingOwnerName
		}
	};
};

export const actions = {
	updateName: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const name = formData.get('name')?.toString().trim();

		if (!name || name.length < 1) {
			return fail(400, { error: 'A név nem lehet üres.' });
		}

		try {
			await db.update(participants).set({ name }).where(eq(participants.id, locals.participant.id));

			logger.audit({
				category: 'Admin',
				event: 'Participant name updated',
				userId: locals.participant.id,
				metadata: { newName: name }
			});
		} catch (e) {
			logger.error({ category: 'Admin', event: 'Failed to update participant name', error: e });
			return fail(500, { error: 'Nem sikerült frissíteni a nevet.' });
		}

		setToastCookie(cookies, 'name_updated');
		return { success: true, field: 'name' };
	},

	updateCoupleName: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const displayName = formData.get('displayName')?.toString().trim();

		if (!displayName || displayName.length < 1) {
			return fail(400, { error: 'A pár neve nem lehet üres.' });
		}

		try {
			await db
				.update(couples)
				.set({ displayName, updatedAt: new Date() })
				.where(eq(couples.id, locals.couple.id));

			logger.audit({
				category: 'Admin',
				event: 'Couple display name updated',
				userId: locals.participant.id,
				spaceId: locals.couple.id,
				metadata: { newName: displayName }
			});
		} catch (e) {
			logger.error({ category: 'Admin', event: 'Failed to update couple name', error: e });
			return fail(500, { error: 'Nem sikerült frissíteni a pár nevét.' });
		}

		setToastCookie(cookies, 'couple_name_updated');
		return { success: true, field: 'coupleName' };
	},

	linkAvatarFile: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const fileId = formData.get('fileId')?.toString();

		if (!fileId) return fail(400, { error: 'Hiányzó fájl azonosító.' });

		try {
			const [file] = await db
				.select({ id: files.id })
				.from(files)
				.where(
					and(
						eq(files.id, fileId),
						eq(files.coupleId, locals.couple.id),
						eq(files.uploadStatus, 'completed')
					)
				)
				.limit(1);

			if (!file) return fail(404, { error: 'Fájl nem található.' });

			await db
				.update(files)
				.set({ entityType: 'avatar', avatarOf: locals.participant.id, updatedAt: new Date() })
				.where(eq(files.id, fileId));

			setToastCookie(cookies, 'avatar_updated');
		} catch (e) {
			logger.error({ category: 'Admin', event: 'Failed to link avatar file', error: e });
			return fail(500, { error: 'Nem sikerült beállítani a profilképet.' });
		}

		return { success: true, field: 'avatar' };
	},

	unlinkAvatar: async ({ locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		try {
			await db
				.update(files)
				.set({ entityType: '', avatarOf: null, updatedAt: new Date() })
				.where(
					and(
						eq(files.coupleId, locals.couple.id),
						eq(files.entityType, 'avatar'),
						eq(files.avatarOf, locals.participant.id),
						eq(files.uploadStatus, 'completed'),
						isNull(files.deletedAt)
					)
				);

			setToastCookie(cookies, 'avatar_updated');
		} catch (e) {
			logger.error({ category: 'Admin', event: 'Failed to unlink avatar', error: e });
			return fail(500, { error: 'Nem sikerült eltávolítani a profilképet.' });
		}

		return { success: true, field: 'avatar' };
	},

	linkBannerFile: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const fileId = formData.get('fileId')?.toString();

		if (!fileId) return fail(400, { error: 'Hiányzó fájl azonosító.' });

		try {
			const [file] = await db
				.select({ id: files.id })
				.from(files)
				.where(
					and(
						eq(files.id, fileId),
						eq(files.coupleId, locals.couple.id),
						eq(files.uploadStatus, 'completed')
					)
				)
				.limit(1);

			if (!file) return fail(404, { error: 'Fájl nem található.' });

			await db
				.update(files)
				.set({ entityType: 'couple_banner', updatedAt: new Date() })
				.where(eq(files.id, fileId));

			setToastCookie(cookies, 'banner_updated');
		} catch (e) {
			logger.error({ category: 'Admin', event: 'Failed to link banner file', error: e });
			return fail(500, { error: 'Nem sikerült beállítani a bannert.' });
		}

		return { success: true, field: 'banner' };
	},

	unlinkBanner: async ({ locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		try {
			await db
				.update(files)
				.set({ entityType: '', updatedAt: new Date() })
				.where(
					and(
						eq(files.coupleId, locals.couple.id),
						eq(files.entityType, 'couple_banner'),
						eq(files.uploadStatus, 'completed'),
						isNull(files.deletedAt)
					)
				);

			logger.audit({
				category: 'Storage',
				event: 'Couple banner removed',
				userId: locals.participant.id,
				spaceId: locals.couple.id
			});
			setToastCookie(cookies, 'banner_removed');
		} catch (error) {
			logger.error({
				category: 'Storage',
				event: 'Failed to remove couple banner',
				userId: locals.participant.id,
				spaceId: locals.couple.id,
				error
			});
			return fail(500, { error: 'Nem sikerült eltávolítani a bannert.' });
		}

		return { success: true, field: 'banner' };
	},

	linkPartnerAvatar: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const fileId = formData.get('fileId')?.toString();
		const participantId = formData.get('participantId')?.toString();

		if (!fileId || !participantId) return fail(400, { error: 'Hiányzó adatok.' });

		// Verify the participant belongs to this couple
		const [targetParticipant] = await db
			.select({ id: participants.id })
			.from(participants)
			.where(and(eq(participants.id, participantId), eq(participants.coupleId, locals.couple.id)))
			.limit(1);

		if (!targetParticipant) return fail(404, { error: 'Partner nem található.' });

		try {
			const [file] = await db
				.select({ id: files.id })
				.from(files)
				.where(
					and(
						eq(files.id, fileId),
						eq(files.coupleId, locals.couple.id),
						eq(files.uploadStatus, 'completed')
					)
				)
				.limit(1);

			if (!file) return fail(404, { error: 'Fájl nem található.' });

			await db
				.update(files)
				.set({ entityType: 'avatar', avatarOf: participantId, updatedAt: new Date() })
				.where(eq(files.id, fileId));

			setToastCookie(cookies, 'avatar_updated');
		} catch (e) {
			logger.error({ category: 'Admin', event: 'Failed to link partner avatar', error: e });
			return fail(500, { error: 'Nem sikerült beállítani a profilképet.' });
		}

		return { success: true, field: 'avatar' };
	},

	unlinkPartnerAvatar: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const participantId = formData.get('participantId')?.toString();

		if (!participantId) return fail(400, { error: 'Hiányzó partner azonosító.' });

		try {
			await db
				.update(files)
				.set({ entityType: '', avatarOf: null, updatedAt: new Date() })
				.where(
					and(
						eq(files.coupleId, locals.couple.id),
						eq(files.entityType, 'avatar'),
						eq(files.avatarOf, participantId),
						eq(files.uploadStatus, 'completed'),
						isNull(files.deletedAt)
					)
				);

			setToastCookie(cookies, 'avatar_updated');
		} catch (e) {
			logger.error({ category: 'Admin', event: 'Failed to unlink partner avatar', error: e });
			return fail(500, { error: 'Nem sikerült eltávolítani a profilképet.' });
		}

		return { success: true, field: 'avatar' };
	}
} satisfies Actions;
