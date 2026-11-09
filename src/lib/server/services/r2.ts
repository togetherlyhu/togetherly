import { S3Client } from '@aws-sdk/client-s3';
import { config } from '$lib/server/config/env';

export const r2 = new S3Client({
	endpoint: config.r2.endpoint,
	region: config.r2.region,
	credentials: {
		accessKeyId: config.r2.accessKeyId,
		secretAccessKey: config.r2.secretAccessKey
	},
	forcePathStyle: true
});

export const BUCKET = config.r2.bucket;
export const R2_ACCOUNT_ID = config.r2.accountId;
export const CDN_BASE_URL = config.upload.cdnBaseUrl;

export function getPublicUrl(key: string): string {
	const base = (config.upload.cdnBaseUrl ?? '').replace(/\/+$/, '');
	return base ? `${base}/${key}` : key;
}
