import os from 'node:os';
import { statfs } from 'node:fs/promises';
import { HeadBucketCommand, ListMultipartUploadsCommand } from '@aws-sdk/client-s3';
import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { config } from '$lib/server/config/env';
import { db, pool } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { sql } from 'drizzle-orm';
import { BUCKET, r2 } from '$lib/server/services/r2';

type DiagnosticResult<T> = { status: 'ok'; details: T } | { status: 'error'; message: string };

type DatabaseDetails = {
	database: string;
	version: string;
	size: string;
	size_bytes: string;
	connection_count: number;
	active_connections: number;
	idle_connections: number;
	max_connections: number;
	transactions_committed: string;
	transactions_rolled_back: string;
	deadlocks: string;
	poolTotal: number;
	poolIdle: number;
	poolWaiting: number;
	files: {
		completedCount: number;
		completedBytes: string;
		pendingCount: number;
		failedCount: number;
		trashedCount: number;
		liveCompletedBytes: string;
	};
};

type R2Details = {
	bucket: string;
	endpointHost: string | null;
	region: string;
	multipartCount: number;
	oldestMultipartStartedAt: Date | null;
};

async function loadDatabaseDetails(): Promise<DiagnosticResult<DatabaseDetails>> {
	try {
		const [databaseResult, fileResult] = await Promise.all([
			pool.query<{
				database: string;
				version: string;
				size: string;
				size_bytes: string;
				connection_count: number;
				active_connections: number;
				idle_connections: number;
				max_connections: number;
				transactions_committed: string;
				transactions_rolled_back: string;
				deadlocks: string;
			}>(`
				SELECT
					current_database() AS database,
					current_setting('server_version') AS version,
					pg_size_pretty(pg_database_size(current_database())) AS size,
					pg_database_size(current_database())::text AS size_bytes,
					(SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()) AS connection_count,
					(SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database() AND state = 'active') AS active_connections,
					(SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database() AND state = 'idle') AS idle_connections,
					current_setting('max_connections')::int AS max_connections,
					COALESCE((SELECT xact_commit::text FROM pg_stat_database WHERE datname = current_database()), '0') AS transactions_committed,
					COALESCE((SELECT xact_rollback::text FROM pg_stat_database WHERE datname = current_database()), '0') AS transactions_rolled_back,
					COALESCE((SELECT deadlocks::text FROM pg_stat_database WHERE datname = current_database()), '0') AS deadlocks
			`),
			db
				.select({
					completedCount: sql<number>`count(*) filter (where ${files.uploadStatus} = 'completed')::int`,
					completedBytes: sql<string>`coalesce(sum(${files.fileSize}) filter (where ${files.uploadStatus} = 'completed'), 0)::text`,
					pendingCount: sql<number>`count(*) filter (where ${files.uploadStatus} = 'pending')::int`,
					failedCount: sql<number>`count(*) filter (where ${files.uploadStatus} = 'failed')::int`,
					trashedCount: sql<number>`count(*) filter (where ${files.deletedAt} is not null)::int`,
					liveCompletedBytes: sql<string>`coalesce(sum(${files.fileSize}) filter (where ${files.uploadStatus} = 'completed' and ${files.deletedAt} is null), 0)::text`
				})
				.from(files)
		]);

		return {
			status: 'ok',
			details: {
				...databaseResult.rows[0],
				poolTotal: pool.totalCount,
				poolIdle: pool.idleCount,
				poolWaiting: pool.waitingCount,
				files: fileResult[0]
			}
		};
	} catch (error) {
		return {
			status: 'error',
			message: error instanceof Error ? error.message : 'Database diagnostics failed'
		};
	}
}

async function loadR2Details(): Promise<DiagnosticResult<R2Details>> {
	try {
		await r2.send(new HeadBucketCommand({ Bucket: BUCKET }));

		let multipartCount = 0;
		let oldestMultipartStartedAt: Date | null = null;
		let keyMarker: string | undefined;
		let uploadIdMarker: string | undefined;
		let isTruncated = true;

		while (isTruncated) {
			const result = await r2.send(
				new ListMultipartUploadsCommand({
					Bucket: BUCKET,
					Prefix: 'originals/',
					KeyMarker: keyMarker,
					UploadIdMarker: uploadIdMarker
				})
			);

			for (const upload of result.Uploads ?? []) {
				multipartCount++;
				if (
					upload.Initiated &&
					(!oldestMultipartStartedAt || upload.Initiated < oldestMultipartStartedAt)
				) {
					oldestMultipartStartedAt = upload.Initiated;
				}
			}

			isTruncated = result.IsTruncated ?? false;
			keyMarker = result.NextKeyMarker;
			uploadIdMarker = result.NextUploadIdMarker;
			if (isTruncated && !keyMarker) {
				throw new Error('R2 multipart listing is truncated without a continuation key');
			}
		}

		let endpointHost: string | null = null;
		try {
			endpointHost = new URL(config.r2.endpoint).host;
		} catch {
			endpointHost = null;
		}

		return {
			status: 'ok',
			details: {
				bucket: BUCKET,
				endpointHost,
				region: config.r2.region,
				multipartCount,
				oldestMultipartStartedAt
			}
		};
	} catch (error) {
		return {
			status: 'error',
			message: error instanceof Error ? error.message : 'R2 diagnostics failed'
		};
	}
}

export const load: PageServerLoad = async ({ locals, fetch }) => {
	requirePermission(locals, 'system.view');

	const [healthResult, database, r2Details, diskResult] = await Promise.allSettled([
		fetch('/api/health').then(async (res) =>
			res.ok ? res.json() : { status: 'error', checks: {} }
		),
		loadDatabaseDetails(),
		loadR2Details(),
		statfs(process.cwd())
	]);

	const health =
		healthResult.status === 'fulfilled'
			? healthResult.value
			: { status: 'error', checks: {}, timestamp: new Date().toISOString() };

	const cpuCount = os.availableParallelism();
	const cpuUsage = process.cpuUsage();
	const processCpuPercent =
		((cpuUsage.user + cpuUsage.system) / (process.uptime() * 1_000_000 * cpuCount)) * 100;

	const disk =
		diskResult.status === 'fulfilled'
			? {
					status: 'ok' as const,
					path: process.cwd(),
					totalBytes: diskResult.value.blocks * diskResult.value.bsize,
					availableBytes: diskResult.value.bavail * diskResult.value.bsize
				}
			: {
					status: 'error' as const,
					message:
						diskResult.reason instanceof Error
							? diskResult.reason.message
							: 'Unable to read filesystem statistics'
				};

	return {
		health,
		diagnostics: {
			server: {
				hostname: os.hostname(),
				platform: `${os.type()} ${os.release()}`,
				architecture: os.arch(),
				nodeVersion: process.version,
				uptimeSeconds: process.uptime(),
				cpuCount,
				loadAverage: os.loadavg(),
				processCpuPercent,
				processMemory: process.memoryUsage(),
				systemMemoryTotal: os.totalmem(),
				systemMemoryAvailable: os.freemem()
			},
			disk,
			database:
				database.status === 'fulfilled'
					? database.value
					: {
							status: 'error' as const,
							message:
								database.reason instanceof Error
									? database.reason.message
									: 'Database diagnostics failed'
						},
			r2:
				r2Details.status === 'fulfilled'
					? r2Details.value
					: {
							status: 'error' as const,
							message:
								r2Details.reason instanceof Error
									? r2Details.reason.message
									: 'R2 diagnostics failed'
						}
		}
	};
};
