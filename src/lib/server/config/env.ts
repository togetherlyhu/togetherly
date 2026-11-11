/**
 * Centralized, fail-fast environment configuration. No schema-validation
 * library (Zod) is used on purpose — this project intentionally stays
 * lightweight, so validation is a handful of small manual checks that throw
 * a clear error message at server boot if something required is missing.
 */
import { env } from '$env/dynamic/private';
import { dev } from '$app/environment';

function required(name: string, value: string | undefined): string {
	if (!value || value.trim() === '') {
		throw new Error(`Missing required environment variable: ${name}`);
	}
	return value;
}

function bool(value: string | undefined, fallback: boolean): boolean {
	if (value === undefined || value.trim() === '') return fallback;
	return value.toLowerCase() === 'true' || value === '1';
}

export const config = {
	database: {
		url: required('DATABASE_URL', env.DATABASE_URL)
	},
	smtp: {
		host: required('SMTP_HOST', env.SMTP_HOST),
		port: Number(env.SMTP_PORT ?? 587),
		secure: bool(env.SMTP_SECURE, false),
		user: env.SMTP_USER?.trim() || undefined,
		pass: env.SMTP_PASS?.trim() || undefined,
		fromName: env.SMTP_FROM_NAME?.trim() || 'Togetherly',
		fromEmail: required('SMTP_FROM_EMAIL', env.SMTP_FROM_EMAIL)
	},
	app: {
		name: 'Togetherly',
		baseUrl: dev ? 'http://localhost:5173' : required('APP_BASE_URL', env.APP_BASE_URL),
		timezone: 'Europe/Budapest'
	},
	logging: {
		format: env.LOG_FORMAT?.trim() || 'text'
	},
	memories: {
		maxPerDate: env.MAX_MEMORIES_PER_DATE ? Number(env.MAX_MEMORIES_PER_DATE) : 0
	},
	admin: {
		email: env.ADMIN_EMAIL?.trim().toLowerCase() || null
	},
	r2: {
		accountId: env.R2_ACCOUNT_ID?.trim() || undefined,
		endpoint: required('R2_ENDPOINT', env.R2_ENDPOINT),
		bucket: required('R2_BUCKET', env.R2_BUCKET),
		accessKeyId: required('R2_ACCESS_KEY_ID', env.R2_ACCESS_KEY_ID),
		secretAccessKey: required('R2_SECRET_ACCESS_KEY', env.R2_SECRET_ACCESS_KEY),
		region: env.R2_REGION?.trim() || 'auto'
	},
	upload: {
		presignedUploadUrlExpiry: Number(env.PRESIGNED_UPLOAD_URL_EXPIRY ?? 900),
		presignedDownloadUrlExpiry: Number(env.PRESIGNED_DOWNLOAD_URL_EXPIRY ?? 300),
		sessionExpiryHours: Number(env.UPLOAD_SESSION_EXPIRY_HOURS ?? 24),
		multipartPartSizeMb: Number(env.MULTIPART_PART_SIZE_MB ?? 5),
		maxImageSizeMb: Number(env.MAX_IMAGE_SIZE_MB ?? 1024),
		maxVideoSizeMb: Number(env.MAX_VIDEO_SIZE_MB ?? 1024),
		maxCoupleStorageGb: Number(env.MAX_COUPLE_STORAGE_GB ?? 0.5),
		rateLimitPerMinute: Number(env.UPLOAD_RATE_LIMIT ?? 60),
		cdnBaseUrl: env.CDN_BASE_URL?.trim() || null
	},
	processing: {
		imageConcurrency: Number(env.IMAGE_PROCESSING_CONCURRENCY ?? 2),
		videoConcurrency: Number(env.VIDEO_PROCESSING_CONCURRENCY ?? 1),
		transcodePreset: env.TRANSCODE_PRESET?.trim() || 'fast',
		transcodeCrf: Number(env.TRANSCODE_CRF ?? 23)
	},
	stripe: {
		secretKey: env.STRIPE_SECRET_KEY?.trim() || undefined,
		publishableKey: env.STRIPE_PUBLISHABLE_KEY?.trim() || undefined,
		webhookSecret: env.STRIPE_WEBHOOK_SECRET?.trim() || undefined,
		priceMonthly: env.STRIPE_PRICE_MONTHLY?.trim() || undefined,
		priceYearly: env.STRIPE_PRICE_YEARLY?.trim() || undefined,
		paymentMethodConfiguration: env.STRIPE_PAYMENT_METHOD_CONFIGURATION?.trim() || undefined
	}
};

export function updateConfigAppUrl(url: string) {
	config.app.baseUrl = url;
}
