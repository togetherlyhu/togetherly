import type { PageServerLoad } from './$types';
import { requirePermission, deleteParticipantCascade } from '$lib/server/services/admin';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { fail } from '@sveltejs/kit';
import { or, sql } from 'drizzle-orm';
import { participants, couples } from '$lib/server/db/schema';
import { desc, inArray, count, and, eq, ilike } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'users.view');

	const search = url.searchParams.get('search') ?? '';
	const roleFilter = url.searchParams.get('role') ?? '';
	const verifiedFilter = url.searchParams.get('verified') ?? '';
	const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
	const pageSize = Math.min(100, Math.max(10, Number(url.searchParams.get('pageSize') ?? '25')));

	const conditions = [];
	if (search) {
		conditions.push(
			or(ilike(participants.name, `%${search}%`), ilike(participants.email, `%${search}%`))
		);
	}
	if (roleFilter) {
		conditions.push(eq(participants.role, roleFilter));
	}
	if (verifiedFilter === 'true') {
		conditions.push(sql`${participants.verifiedAt} IS NOT NULL`);
	} else if (verifiedFilter === 'false') {
		conditions.push(sql`${participants.verifiedAt} IS NULL`);
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const [totalResult] = await db.select({ value: count() }).from(participants).where(whereClause);
	const total = Number(totalResult?.value ?? 0);
	const totalPages = Math.max(1, Math.ceil(total / pageSize));
	const safePage = Math.min(page, totalPages);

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
		.where(whereClause)
		.orderBy(desc(participants.createdAt))
		.limit(pageSize)
		.offset((safePage - 1) * pageSize);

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

	return {
		participants: enriched,
		pagination: { page: safePage, pageSize, total, totalPages },
		filters: { search, role: roleFilter, verified: verifiedFilter }
	};
};

export const actions = {
	bulkDelete: async ({ request, locals }) => {
		requirePermission(locals, 'users.suspend');

		const formData = await request.formData();
		const ids = formData.get('ids')?.toString();
		if (!ids) return fail(400, { error: 'Hiányzó azonosítók.' });

		const idList = ids.split(',').filter(Boolean);
		if (idList.length === 0) return fail(400, { error: 'Nincsenek kiválasztott felhasználók.' });

		let deleted = 0;
		for (const id of idList) {
			try {
				await deleteParticipantCascade(id);
				deleted++;
			} catch {
				// Continue with remaining
			}
		}

		logger.audit({
			category: 'Admin',
			event: 'Participants bulk deleted',
			userId: locals.participant!.id,
			metadata: { requested: idList.length, deleted }
		});

		return { success: true, deleted, requested: idList.length };
	}
};
