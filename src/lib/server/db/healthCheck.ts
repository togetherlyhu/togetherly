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
			logger.info('Database connection OK');
			return;
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);

			if (attempt < retries) {
				logger.warn(
					`Database connection attempt ${attempt}/${retries} failed (${message}), retrying in ${delayMs / 1000}s...`
				);
				await new Promise((resolve) => setTimeout(resolve, delayMs));
			} else {
				logger.error(
					`Database connection failed after ${retries} attempts. Last error: ${message}`
				);
				throw new Error(`Database unreachable after ${retries} attempts: ${message}`, {
					cause: err
				});
			}
		}
	}
}
