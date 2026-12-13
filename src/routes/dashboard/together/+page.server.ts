import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { christmasPreferences, participants } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { isChristmasModeActive } from '$lib/utils/christmasSeason';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');
	if (url.searchParams.has('seasonal')) throw redirect(303, '/dashboard/together');

	const [coupleParticipants, [preference]] = await Promise.all([
		db
			.select({ id: participants.id, name: participants.name })
			.from(participants)
			.where(eq(participants.coupleId, locals.couple.id)),
		db
			.select({ mode: christmasPreferences.mode })
			.from(christmasPreferences)
			.where(eq(christmasPreferences.participantId, locals.participant.id))
			.limit(1)
	]);
	const christmasActive = isChristmasModeActive(preference?.mode);

	return {
		participants: coupleParticipants,
		participantId: locals.participant.id,
		seasonal: christmasActive,
		christmasActive
	};
};
