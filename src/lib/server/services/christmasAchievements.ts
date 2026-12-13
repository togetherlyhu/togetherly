import { db } from '../db';
import { christmasAchievements, christmasParticipantAchievements } from '../db/schema';
import { eq } from 'drizzle-orm';
import { logger } from './logging/logger';

export type ChristmasAchievementKey =
	'advent-opener' | 'gift-giver' | 'challenge-complete' | 'letter-sender';

export async function awardChristmasAchievement(
	coupleId: string,
	participantId: string,
	key: ChristmasAchievementKey
): Promise<void> {
	try {
		const [achievement] = await db
			.select({ id: christmasAchievements.id })
			.from(christmasAchievements)
			.where(eq(christmasAchievements.key, key))
			.limit(1);
		if (!achievement) return;

		await db
			.insert(christmasParticipantAchievements)
			.values({
				coupleId,
				participantId,
				achievementId: achievement.id,
				progress: 1,
				unlockedAt: new Date()
			})
			.onConflictDoNothing({
				target: [
					christmasParticipantAchievements.participantId,
					christmasParticipantAchievements.achievementId
				]
			});
	} catch (error) {
		logger.error({
			category: 'System',
			event: 'Christmas achievement award failed',
			error,
			metadata: { coupleId, participantId, achievementKey: key }
		});
	}
}
