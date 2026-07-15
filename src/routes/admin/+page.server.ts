import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { couples, participants, dates, memories } from '$lib/server/db/schema';
import { count, type Table } from 'drizzle-orm';

async function safeCount(table: Table) {
	try {
		const result = await db.select({ value: count() }).from(table);
		return Number(result[0]?.value ?? 0);
	} catch {
		return 0;
	}
}

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.isAdmin);

	const coupleCount = await safeCount(couples);
	const participantCount = await safeCount(participants);
	const dateCount = await safeCount(dates);
	const memoryCount = await safeCount(memories);

	return {
		stats: {
			couples: coupleCount,
			participants: participantCount,
			dates: dateCount,
			memories: memoryCount
		}
	};
};
