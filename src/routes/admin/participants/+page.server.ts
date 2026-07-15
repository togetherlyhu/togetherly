import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { participants, couples } from '$lib/server/db/schema';
import { desc, eq, inArray } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.isAdmin);

	const allParticipants = await db
		.select({
			id: participants.id,
			name: participants.name,
			email: participants.email,
			role: participants.role,
			coupleId: participants.coupleId,
			verifiedAt: participants.verifiedAt,
			createdAt: participants.createdAt
		})
		.from(participants)
		.orderBy(desc(participants.createdAt));

	const coupleIds = [
		...new Set(allParticipants.map((p) => p.coupleId).filter(Boolean))
	] as string[];
	const coupleMap = new Map<string, { displayName: string | null; name: string | null }>();

	if (coupleIds.length > 0) {
		const coupleRows = await db
			.select({ id: couples.id, displayName: couples.displayName, name: couples.name })
			.from(couples)
			.where(inArray(couples.id, coupleIds));
		for (const c of coupleRows) {
			coupleMap.set(c.id, { displayName: c.displayName, name: c.name });
		}
	}

	const enriched = allParticipants.map((p) => {
		const couple = p.coupleId ? coupleMap.get(p.coupleId) : null;
		return { ...p, coupleName: couple?.displayName || couple?.name || null };
	});

	return { participants: enriched };
};
