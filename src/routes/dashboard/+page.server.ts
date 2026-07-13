import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates, participants } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant) throw redirect(302, '/auth');
	if (!locals.couple) throw redirect(302, '/create');

	const coupleDates = await db
		.select()
		.from(dates)
		.where(eq(dates.coupleId, locals.couple.id))
		.orderBy(desc(dates.createdAt));

	const coupleParticipants = await db
		.select({
			name: participants.name,
			email: participants.email
		})
		.from(participants)
		.where(eq(participants.coupleId, locals.couple.id));

	return {
		couple: locals.couple,
		dates: coupleDates,
		participants: coupleParticipants,
		participantName: locals.participant.name
	};
};
