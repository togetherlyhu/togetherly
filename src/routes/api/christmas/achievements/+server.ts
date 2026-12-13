import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasAchievements, christmasParticipantAchievements } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const achievements = await db
		.select({
			id: christmasAchievements.id,
			key: christmasAchievements.key,
			title: christmasAchievements.title,
			description: christmasAchievements.description,
			icon: christmasAchievements.icon,
			secret: christmasAchievements.secret,
			progress: christmasParticipantAchievements.progress,
			unlockedAt: christmasParticipantAchievements.unlockedAt
		})
		.from(christmasAchievements)
		.leftJoin(
			christmasParticipantAchievements,
			and(
				eq(christmasParticipantAchievements.achievementId, christmasAchievements.id),
				eq(christmasParticipantAchievements.participantId, locals.participant.id)
			)
		);
	return json({ achievements });
};
