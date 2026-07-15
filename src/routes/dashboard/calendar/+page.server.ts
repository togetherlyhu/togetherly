import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { TIME_SLOT_OPTIONS, findOptionLabel } from '$lib/data/questions';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.couple) throw redirect(302, '/auth');

	const coupleDates = await db
		.select()
		.from(dates)
		.where(eq(dates.coupleId, locals.couple.id))
		.orderBy(desc(dates.createdAt));

	return {
		dates: coupleDates.map((d) => ({
			id: d.id,
			title: d.title,
			status: d.status,
			preferredDate: d.preferredDate,
			preferredTimeSlot: d.preferredTimeSlot,
			preferredTimeExact: d.preferredTimeExact,
			dateType: d.dateType,
			mood: d.mood,
			timeLabel: d.preferredTimeExact
				? `${findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)} • ${d.preferredTimeExact}`
				: findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)
		}))
	};
};
