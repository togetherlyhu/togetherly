import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { sql } from 'drizzle-orm';
import { r2, BUCKET } from '$lib/server/services/r2';
import { HeadBucketCommand } from '@aws-sdk/client-s3';
import { getCurrentVersion } from '$lib/server/services/version';

export const GET: RequestHandler = async () => {
	const checks: Record<string, { status: 'ok' | 'error'; message?: string }> = {};

	// Database
	try {
		await db.select({ one: sql`1` }).from(sql`(SELECT 1) AS t`);
		checks.database = { status: 'ok' };
	} catch (e) {
		checks.database = {
			status: 'error',
			message: e instanceof Error ? e.message : 'Database connection failed'
		};
	}

	// Object storage
	try {
		await r2.send(new HeadBucketCommand({ Bucket: BUCKET }));
		checks.storage = { status: 'ok' };
	} catch (e) {
		checks.storage = {
			status: 'error',
			message: e instanceof Error ? e.message : 'Storage connection failed'
		};
	}

	const allOk = Object.values(checks).every((check) => check.status === 'ok');

	return json(
		{
			status: allOk ? 'ok' : 'degraded',
			timestamp: new Date().toISOString(),
			version: getCurrentVersion().version,
			checks
		},
		{ status: allOk ? 200 : 503 }
	);
};
