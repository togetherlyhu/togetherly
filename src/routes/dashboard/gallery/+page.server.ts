import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { files, participants } from '$lib/server/db/schema';
import { eq, and, isNull, desc, sql, inArray } from 'drizzle-orm';
import { getDownloadUrl } from '$lib/server/services/upload';
import { hasPlusAccess } from '$lib/server/services/entitlements';
import { config } from '$lib/server/config/env';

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
			uploaderId: files.uploaderId,
			createdAt: files.createdAt,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(and(...conditions))
		.orderBy(desc(files.createdAt))
		.limit(limit)
		.offset(offset);

	const uploaderIds = [...new Set(fileList.map((f) => f.uploaderId).filter(Boolean))] as string[];
	const uploaderNameMap = new Map<string, string>();
	const uploaderAvatarMap = new Map<string, string>();

	if (uploaderIds.length > 0) {
		const uploaderRows = await db
			.select({ id: participants.id, name: participants.name })
			.from(participants)
			.where(inArray(participants.id, uploaderIds));
		for (const u of uploaderRows) uploaderNameMap.set(u.id, u.name || '');

		const avatarRows = await db
			.select({ id: files.id, avatarOf: files.avatarOf })
			.from(files)
			.where(
				and(
					inArray(files.avatarOf, uploaderIds),
					eq(files.entityType, 'avatar'),
					eq(files.uploadStatus, 'completed'),
					isNull(files.deletedAt)
				)
			)
			.orderBy(desc(files.createdAt));
		for (const a of avatarRows) {
			if (a.avatarOf && !uploaderAvatarMap.has(a.avatarOf)) {
				uploaderAvatarMap.set(a.avatarOf, a.id);
			}
		}
	}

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
				if (!variant) {
					const uploaderAvatarId = uploaderAvatarMap.get(file.uploaderId);
					let uploaderAvatarUrl: string | null = null;
					if (uploaderAvatarId) {
						try {
							const { url } = await getDownloadUrl(locals.couple!.id, uploaderAvatarId, 'small');
							uploaderAvatarUrl = url;
						} catch {
							uploaderAvatarUrl = null;
						}
					}
					return {
						...file,
						previewUrl: null,
						largeUrl: null,
						originalUrl: null,
						uploaderName: uploaderNameMap.get(file.uploaderId) || null,
						uploaderAvatarUrl
					};
				}
				let previewUrl: string;
				if (file.mimeType === 'image/gif' && !file.processedKeys) {
					const { url } = await getDownloadUrl(locals.couple!.id, file.id, 'original');
					previewUrl = url;
				} else {
					const { url } = await getDownloadUrl(locals.couple!.id, file.id, variant);
					previewUrl = url;
				}
				let largeUrl: string | null = null;
				if (file.mimeType.startsWith('image/') && file.mimeType !== 'image/gif') {
					try {
						const { url } = await getDownloadUrl(locals.couple!.id, file.id, 'large');
						largeUrl = url;
					} catch {
						largeUrl = null;
					}
				}
				const uploaderAvatarId = uploaderAvatarMap.get(file.uploaderId);
				let uploaderAvatarUrl: string | null = null;
				if (uploaderAvatarId) {
					try {
						const { url } = await getDownloadUrl(locals.couple!.id, uploaderAvatarId, 'small');
						uploaderAvatarUrl = url;
					} catch {
						uploaderAvatarUrl = null;
					}
				}
				let originalUrl: string | null = null;
				if (file.mimeType === 'image/gif') {
					try {
						const { url } = await getDownloadUrl(locals.couple!.id, file.id, 'original');
						originalUrl = url;
					} catch {
						originalUrl = null;
					}
				}
				return {
					...file,
					previewUrl,
					largeUrl: file.mimeType === 'image/gif' ? null : largeUrl,
					originalUrl,
					uploaderName: uploaderNameMap.get(file.uploaderId) || null,
					uploaderAvatarUrl
				};
			} catch {
				return { ...file, previewUrl: null, largeUrl: null, originalUrl: null, uploaderName: null, uploaderAvatarUrl: null };
			}
		})
	);

	const [storageResult] = await db
		.select({ total: sql<number>`COALESCE(SUM(${files.fileSize}), 0)::bigint` })
		.from(files)
		.where(
			and(
				eq(files.coupleId, locals.couple.id),
				eq(files.uploadStatus, 'completed'),
				isNull(files.deletedAt)
			)
		);

	const plus = await hasPlusAccess(locals.couple.id);
	const maxStorageGb = plus ? 20 : config.upload.maxCoupleStorageGb;
	const usedBytes = Number(storageResult?.total ?? 0);
	const maxBytes = maxStorageGb * 1024 * 1024 * 1024;
	const percent = Math.round((usedBytes / maxBytes) * 100);

	function formatBytes(bytes: number): string {
		if (bytes === 0) return '0 B';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
		return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
	}

	return {
		files: filesWithUrls,
		total,
		currentPage: page,
		totalPages,
		filter,
		storage: {
			usedBytes,
			maxBytes,
			percent,
			usedFormatted: formatBytes(usedBytes),
			maxFormatted: `${maxStorageGb} GB`
		}
	};
};
