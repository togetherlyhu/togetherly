import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { config } from '../config/env';
import { logger } from '../services/logging/logger';

const pool = new Pool({
	connectionString: config.database.url,
	max: 20,
	idleTimeoutMillis: 30000,
	connectionTimeoutMillis: 5000
});

pool.on('error', (err) => {
	logger.error('Unexpected database pool error', { error: err.message });
});

export const db = drizzle(pool, { schema });
export { pool };

export async function closePool(): Promise<void> {
	await pool.end();
	logger.info('Database pool closed');
}
