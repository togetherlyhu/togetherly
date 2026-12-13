import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasAdventProgress, christmasContent } from '$lib/server/db/schema';
import { awardChristmasAchievement } from '$lib/server/services/christmasAchievements';
import { and, eq } from 'drizzle-orm';

export const POST: RequestHandler = async ({ locals, params }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });

	const dayNumber = Number(params.day);
	if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 24)
		return json({ error: 'Érvénytelen adventi nap.' }, { status: 400 });

	const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Budapest' }).format(
		new Date()
	);
	const [yearPart, monthPart, dayPart] = dateKey.split('-');
	const year = Number(yearPart);
	const month = Number(monthPart);
	const availableDay = month === 12 ? Number(dayPart) : 0;
	if (dayNumber > availableDay) {
		return json(
			{
				error: `A ${dayNumber}. adventi ablakot csak december ${dayNumber}. napján nyithatod ki.`
			},
			{ status: 403 }
		);
	}

	const [content] = await db
		.select({ title: christmasContent.title, body: christmasContent.body })
		.from(christmasContent)
		.where(
			and(
				eq(christmasContent.type, 'advent'),
				eq(christmasContent.dayNumber, dayNumber),
				eq(christmasContent.status, 'published')
			)
		)
		.limit(1);
	if (!content) return json({ error: 'Ehhez a naphoz még nincs tartalom.' }, { status: 404 });

	const now = new Date();
	await db
		.insert(christmasAdventProgress)
		.values({
			coupleId: locals.couple.id,
			participantId: locals.participant.id,
			dayNumber,
			openedAt: now,
			year
		})
		.onConflictDoUpdate({
			target: [
				christmasAdventProgress.coupleId,
				christmasAdventProgress.participantId,
				christmasAdventProgress.year,
				christmasAdventProgress.dayNumber
			],
			set: { openedAt: now }
		});

	await awardChristmasAchievement(locals.couple.id, locals.participant.id, 'advent-opener');

	return json({ title: content.title, body: content.body });
};
