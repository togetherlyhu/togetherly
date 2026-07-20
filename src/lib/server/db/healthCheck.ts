import { sql } from 'drizzle-orm';
import { db } from '.';
import { logger } from '../services/logging/logger';

/**
 * Startup database health check with retry logic.
 * Verifies the DB is reachable before the app starts accepting requests.
 * If all retries fail, the caller should let the process exit.
 */
export async function checkDatabaseConnection(
	retries: number = 3,
	delayMs: number = 5000
): Promise<void> {
	for (let attempt = 1; attempt <= retries; attempt++) {
		try {
			await db.select({ one: sql`1` }).from(sql`(SELECT 1) AS t`);
			logger.info({ category: 'Database', event: 'Database connection OK' });
			return;
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);

			if (attempt < retries) {
				logger.warn({
					category: 'Database',
					event: 'Database connection attempt failed',
					metadata: { attempt, retries, retryIn: delayMs / 1000 },
					error: message
				});
				await new Promise((resolve) => setTimeout(resolve, delayMs));
			} else {
				logger.error({
					category: 'Database',
					event: 'Database connection failed',
					metadata: { retries },
					error: message
				});
				throw new Error(`Database unreachable after ${retries} attempts: ${message}`, {
					cause: err
				});
			}
		}
	}
}
