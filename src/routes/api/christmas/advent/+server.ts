import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasAdventProgress, christmasContent } from '$lib/server/db/schema';
import { and, asc, eq, isNotNull } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const now = new Intl.DateTimeFormat('en-US', {
		timeZone: 'Europe/Budapest',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric'
	}).formatToParts(new Date());
	const month = Number(now.find((p) => p.type === 'month')?.value);
	const day = Number(now.find((p) => p.type === 'day')?.value);
	const year = Number(now.find((p) => p.type === 'year')?.value);
	const availableDay = month === 12 ? day : 0;

	const [content, progress] = await Promise.all([
		db
			.select()
			.from(christmasContent)
			.where(
				and(
					eq(christmasContent.type, 'advent'),
					eq(christmasContent.status, 'published'),
					isNotNull(christmasContent.dayNumber)
				)
			)
			.orderBy(asc(christmasContent.dayNumber)),
		db
			.select()
			.from(christmasAdventProgress)
			.where(
				and(
					eq(christmasAdventProgress.coupleId, locals.couple.id),
					eq(christmasAdventProgress.participantId, locals.participant.id),
					eq(christmasAdventProgress.year, year)
				)
			)
	]);
	return json({
		year,
		availableDay,
		content: content.map((item) => {
			const unlocked = Boolean(item.dayNumber && item.dayNumber <= availableDay);
			return {
				dayNumber: item.dayNumber,
				title: item.title,
				body: unlocked ? item.body : null,
				unlocked,
				opened: progress.some((entry) => entry.dayNumber === item.dayNumber)
			};
		})
	});
};
