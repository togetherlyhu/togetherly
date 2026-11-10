import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { verificationCodes, participants } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'users.view');

	const codes = await db
		.select({
			id: verificationCodes.id,
			email: verificationCodes.pendingEmail,
			participantId: verificationCodes.participantId,
			participantName: participants.name,
			expiresAt: verificationCodes.expiresAt,
			usedAt: verificationCodes.usedAt,
			createdAt: verificationCodes.createdAt
		})
		.from(verificationCodes)
		.leftJoin(participants, eq(verificationCodes.participantId, participants.id))
		.orderBy(desc(verificationCodes.createdAt))
		.limit(200);

	const now = new Date();
	const enriched = codes.map((code) => {
		let status = 'pending';
		if (code.usedAt) status = 'used';
		else if (new Date(code.expiresAt) < now) status = 'expired';
		return { ...code, status };
	});

	return { invitations: enriched };
};
