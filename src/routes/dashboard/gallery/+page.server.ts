import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { eq, and, isNull, desc, sql } from 'drizzle-orm';
import { getDownloadUrl } from '$lib/server/services/upload';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const filter = url.searchParams.get('filter') ?? 'all';
	const page = Number(url.searchParams.get('page') ?? 1);
	const limit = 32;
	const offset = (page - 1) * limit;

	const conditions = [
		eq(files.coupleId, locals.couple.id),
		eq(files.uploadStatus, 'completed'),
		isNull(files.deletedAt),
		sql`${files.entityType} NOT IN ('avatar', 'couple_banner')`
	];

	if (filter === 'images') {
		conditions.push(sql`${files.mimeType} LIKE 'image/%'`);
	} else if (filter === 'videos') {
		conditions.push(sql`${files.mimeType} LIKE 'video/%'`);
	}

	const [countResult] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(files)
		.where(and(...conditions));

	const total = countResult?.count ?? 0;
	const totalPages = Math.ceil(total / limit);

	const fileList = await db
		.select({
			id: files.id,
			originalName: files.originalName,
			mimeType: files.mimeType,
			fileSize: files.fileSize,
			entityType: files.entityType,
			createdAt: files.createdAt,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(and(...conditions))
		.orderBy(desc(files.createdAt))
		.limit(limit)
		.offset(offset);

	const filesWithUrls = await Promise.all(
		fileList.map(async (file) => {
			try {
				let variant: string | null = null;
				if (file.processedKeys) {
					if (file.mimeType.startsWith('image/')) {
						variant = 'small';
					} else if (file.mimeType.startsWith('video/')) {
						variant = 'thumbnail';
					}
				} else if (file.mimeType.startsWith('image/')) {
					variant = 'original';
				}
				if (!variant) return { ...file, previewUrl: null };
				const { url: previewUrl } = await getDownloadUrl(locals.couple!.id, file.id, variant);
				return { ...file, previewUrl };
			} catch {
				return { ...file, previewUrl: null };
			}
		})
	);

	return {
		files: filesWithUrls,
		total,
		currentPage: page,
		totalPages,
		filter
	};
};
