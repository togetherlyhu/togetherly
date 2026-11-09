import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { config } from '../config/env';
import { logger } from '../services/logging/logger';

const pool = new Pool({
	connectionString: config.database.url,
	max: 20,
	idleTimeoutMillis: 30000,
	connectionTimeoutMillis: 5000,
	application_name: 'togetherly'
});

pool.on('error', (err) => {
	logger.error({
		category: 'Database',
		event: 'Unexpected database pool error',
		error: err.message
	});
});

export const db = drizzle(pool, { schema });
export { pool };

export async function closePool(): Promise<void> {
	await pool.end();
	logger.info({ category: 'Database', event: 'Database pool closed' });
}

// ─── Graceful Shutdown ───────────────────────────────────────────────────────

function setupGracefulShutdown() {
	const shutdown = async (signal: string) => {
		logger.info({ category: 'System', event: 'Received shutdown signal', metadata: { signal } });
		await closePool();
		process.exit(0);
	};

	process.on('SIGTERM', () => shutdown('SIGTERM'));
	process.on('SIGINT', () => shutdown('SIGINT'));
}

setupGracefulShutdown();
