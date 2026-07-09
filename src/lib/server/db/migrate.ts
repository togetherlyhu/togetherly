/**
 * Runs pending Drizzle migrations against the SQLite database on server
 * boot (see `src/hooks.server.ts`), so deploying with Docker never requires
 * a manual `db:migrate` step.
 */
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { db } from './index';
import { logger } from '../services/logging/logger';

let didRun = false;

export function runMigrations() {
	if (didRun) return;
	didRun = true;

	migrate(db, { migrationsFolder: 'drizzle' });
	logger.info('Database migrations applied');
}
