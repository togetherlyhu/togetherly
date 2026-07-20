import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';
import { logger } from '../services/logging/logger';
import { config } from '../config/env';

let migrationPromise: Promise<void> | null = null;

async function runSqlMigrations(): Promise<void> {
	const pool = new Pool({ connectionString: config.database.url });
	const client = await pool.connect();

	try {
		await client.query(`
			CREATE TABLE IF NOT EXISTS _migrations (
				tag text PRIMARY KEY,
				applied_at timestamp NOT NULL DEFAULT now()
			)
		`);

		const { rows: applied } = await client.query('SELECT tag FROM _migrations');
		const appliedSet = new Set(applied.map((r) => r.tag));

		const migrationDir = join(process.cwd(), 'drizzle');
		const journal = JSON.parse(readFileSync(join(migrationDir, 'meta', '_journal.json'), 'utf-8'));

		for (const entry of journal.entries) {
			if (appliedSet.has(entry.tag)) continue;

			const sqlFile = readFileSync(join(migrationDir, `${entry.tag}.sql`), 'utf-8');
			const statements = sqlFile
				.split('--> statement-breakpoint')
				.map((s) => s.trim())
				.filter(Boolean);

			for (const stmt of statements) {
				await client.query(stmt);
			}

			await client.query('INSERT INTO _migrations (tag) VALUES ($1)', [entry.tag]);
			logger.info({
				category: 'Database',
				event: 'Migration applied',
				metadata: { tag: entry.tag }
			});
		}

		logger.info({ category: 'Database', event: 'All database migrations applied' });
	} finally {
		client.release();
		await pool.end();
	}
}

export function ensureMigrations(): Promise<void> {
	if (!migrationPromise) {
		migrationPromise = runSqlMigrations().catch((err) => {
			logger.error({ category: 'Database', event: 'Migration failed', error: err });
			migrationPromise = null;
			throw err;
		});
	}
	return migrationPromise;
}

export const runMigrations = ensureMigrations;
