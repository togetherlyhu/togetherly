import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { couples, dates, participants, files } from '$lib/server/db/schema';
import { eq, and, isNull, desc, like, or, sql } from 'drizzle-orm';
import { setToastCookie } from '$lib/server/services/toast';
import { sendCoupleNameChangedNotification } from '$lib/server/services/email';
import { logger } from '$lib/server/services/logging/logger';
import { TIME_SLOT_OPTIONS, findOptionLabel } from '$lib/data/questions';
import { getDownloadUrl } from '$lib/server/services/upload';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const coupleDates = await db
		.select()
		.from(dates)
		.where(eq(dates.coupleId, locals.couple.id))
		.orderBy(desc(dates.createdAt));

	const coupleParticipants = await db
		.select({
			id: participants.id,
			name: participants.name,
			email: participants.email
		})
		.from(participants)
		.where(eq(participants.coupleId, locals.couple.id));

	// Fetch all avatars and banner in parallel
	const coupleId = locals.couple.id;
	const [avatarResults, bannerUrl, recentFiles, galleryCountResult] = await Promise.all([
		Promise.all(
			coupleParticipants.map(async (p) => {
				try {
					const [avatar] = await db
						.select({ id: files.id })
						.from(files)
						.where(
							and(
								eq(files.coupleId, coupleId),
								eq(files.entityType, 'avatar'),
								eq(files.avatarOf, p.id),
								eq(files.uploadStatus, 'completed'),
								isNull(files.deletedAt)
							)
						)
						.orderBy(desc(files.createdAt))
						.limit(1);
					if (!avatar) return { participantId: p.id, url: null };
					const result = await getDownloadUrl(coupleId, avatar.id, 'medium');
					return { participantId: p.id, url: result.url };
				} catch {
					return { participantId: p.id, url: null };
				}
			})
		),
		(async () => {
			try {
				const [bannerFile] = await db
					.select({ id: files.id })
					.from(files)
					.where(
						and(
							eq(files.coupleId, coupleId),
							eq(files.entityType, 'couple_banner'),
							eq(files.uploadStatus, 'completed'),
							isNull(files.deletedAt)
						)
					)
					.orderBy(desc(files.createdAt))
					.limit(1);
				if (!bannerFile) return null;
				const result = await getDownloadUrl(coupleId, bannerFile.id, 'medium');
				return result.url;
			} catch {
				return null;
			}
		})(),
		db
			.select({
				id: files.id,
				memoryId: files.memoryId,
				dateId: files.dateId,
				uploaderId: files.uploaderId,
				originalName: files.originalName,
				mimeType: files.mimeType,
				createdAt: files.createdAt
			})
			.from(files)
			.where(
				and(
					eq(files.coupleId, coupleId),
					eq(files.uploadStatus, 'completed'),
					isNull(files.deletedAt),
					sql`${files.entityType} NOT IN ('avatar', 'couple_banner')`,
					or(like(files.mimeType, 'image/%'), like(files.mimeType, 'video/%'))
				)
			)
			.orderBy(desc(files.createdAt))
			.limit(12),
		db
			.select({ count: sql<number>`count(*)::int` })
			.from(files)
			.where(
				and(
					eq(files.coupleId, coupleId),
					eq(files.uploadStatus, 'completed'),
					isNull(files.deletedAt),
					sql`${files.entityType} NOT IN ('avatar', 'couple_banner')`
				)
			)
	]);

	const avatarUrls: Record<string, string> = {};
	for (const r of avatarResults) {
		if (r.url) avatarUrls[r.participantId] = r.url;
	}

	const participantNames = new Map(
		coupleParticipants.map((participant) => [participant.id, participant.name])
	);
	const dateTitles = new Map(coupleDates.map((date) => [date.id, date.title]));
	const recentMedia = await Promise.all(
		recentFiles.slice(0, 2).map(async (file) => {
			let previewUrl: string | null = null;
			try {
				const variant = file.mimeType.startsWith('video/') ? 'thumbnail' : 'small';
				previewUrl = (await getDownloadUrl(coupleId, file.id, variant, false, false)).url;
			} catch (error) {
				logger.error({
					category: 'Upload',
					event: 'Failed to load dashboard media preview',
					error,
					metadata: { fileId: file.id }
				});
			}
			return {
				id: file.id,
				originalName: file.originalName,
				mimeType: file.mimeType,
				createdAt: file.createdAt,
				dateTitle: file.dateId ? (dateTitles.get(file.dateId) ?? null) : null,
				uploaderName: participantNames.get(file.uploaderId) || null,
				previewUrl
			};
		})
	);

	const mediaEvents = new Map<string, { file: (typeof recentFiles)[number]; count: number }>();
	for (const file of recentFiles) {
		const minute = Math.floor(file.createdAt.getTime() / 60_000);
		const key = `${file.uploaderId}:${file.dateId ?? 'gallery'}:${minute}`;
		const existing = mediaEvents.get(key);
		if (existing) existing.count += 1;
		else mediaEvents.set(key, { file, count: 1 });
	}

	const recentActivity = [
		...coupleDates.slice(0, 5).map((date) => ({
			id: `date-${date.id}`,
			createdAt: date.createdAt,
			actorName: participantNames.get(date.createdBy) || 'Valaki',
			description:
				date.status === 'idea' ? 'rögzített egy randiötletet' : 'rögzített egy közös programot',
			title: date.title || 'Közös program',
			href: `/dashboard/dates/${date.id}`
		})),
		...[...mediaEvents.values()].map(({ file, count }) => ({
			id: `file-${file.id}`,
			createdAt: file.createdAt,
			actorName: participantNames.get(file.uploaderId) || 'Valaki',
			description:
				count > 1
					? `megosztott ${count} új emléket`
					: file.mimeType.startsWith('video/')
						? 'megosztott egy videót'
						: 'megosztott egy fotót',
			title: file.dateId ? dateTitles.get(file.dateId) || 'Közös emlék' : 'Közös emlék',
			href: '/dashboard/gallery'
		}))
	]
		.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
		.slice(0, 4);

	const galleryCount = galleryCountResult[0]?.count ?? 0;

	return {
		couple: locals.couple,
		dates: coupleDates.map((d) => ({
			...d,
			timeLabel: d.preferredTimeExact
				? `${findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)} • ${d.preferredTimeExact}`
				: findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)
		})),
		participants: coupleParticipants.map((p) => ({
			...p,
			avatarUrl: avatarUrls[p.id] || null
		})),
		participantId: locals.participant.id,
		participantName: locals.participant.name,
		bannerUrl,
		galleryCount,
		recentMedia,
		recentActivity
	};
};

export const actions = {
	updateName: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const displayName = formData.get('displayName')?.toString().trim() || null;

		if (displayName && displayName.length > 50) {
			return fail(400, { error: 'A név legfeljebb 50 karakter lehet.' });
		}

		const oldName = locals.couple.displayName || locals.couple.name || 'Ti ketten';

		await db
			.update(couples)
			.set({ displayName, updatedAt: new Date() })
			.where(eq(couples.id, locals.couple.id));

		const newName = displayName || locals.couple.name || 'Ti ketten';

		if (newName !== oldName) {
			const coupleParticipants = await db
				.select({ name: participants.name, email: participants.email })
				.from(participants)
				.where(eq(participants.coupleId, locals.couple.id));

			const actorName = locals.participant.name || 'Valaki';
			const recipients = coupleParticipants.map((p) => ({
				name: p.name || 'Valaki',
				email: p.email
			}));

			sendCoupleNameChangedNotification(actorName, newName, recipients).catch((err) => {
				logger.error({
					category: 'Email',
					event: 'Failed to send couple name change notification',
					error: err
				});
			});
		}

		setToastCookie(cookies, 'name_updated');
		return { success: true };
	}
} satisfies Actions;
