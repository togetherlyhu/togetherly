import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { sql } from 'drizzle-orm';

export const GET: RequestHandler = async () => {
	try {
		await db.select({ one: sql`1` }).from(sql`(SELECT 1) AS t`);
		return json({
			status: 'ok',
			timestamp: new Date().toISOString(),
			version: '1.0.0'
		});
	} catch (e) {
		return json(
			{
				status: 'error',
				timestamp: new Date().toISOString(),
				error: e instanceof Error ? e.message : 'Database connection failed'
			},
			{ status: 503 }
		);
	}
};
