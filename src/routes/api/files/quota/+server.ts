import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { config } from '$lib/server/config/env';
import { hasPlusAccess } from '$lib/server/services/entitlements';

export const GET: RequestHandler = async ({ locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const [result] = await db
		.select({
			usedBytes: sql<number>`COALESCE(SUM(${files.fileSize}), 0)::bigint`,
			fileCount: sql<number>`COUNT(*)::int`
		})
		.from(files)
		.where(
			and(
				eq(files.coupleId, couple.id),
				eq(files.uploadStatus, 'completed'),
				isNull(files.deletedAt)
			)
		);

	const plus = await hasPlusAccess(couple.id);
	const maxStorageGb = plus ? 5 : config.upload.maxCoupleStorageGb;
	const maxBytes = maxStorageGb * 1024 * 1024 * 1024;
	const usedBytes = Number(result?.usedBytes ?? 0);
	const percent = Math.round((usedBytes / maxBytes) * 100);

	return json({
		usedBytes,
		maxBytes,
		percent,
		fileCount: result?.fileCount ?? 0,
		usedFormatted: formatBytes(usedBytes),
		maxFormatted: `${maxStorageGb} GB`
	});
};

function formatBytes(bytes: number): string {
	if (bytes === 0) return '0 B';
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
