/**
 * Centralized, fail-fast environment configuration. No schema-validation
 * library (Zod) is used on purpose — this project intentionally stays
 * lightweight, so validation is a handful of small manual checks that throw
 * a clear error message at server boot if something required is missing.
 */
import { env } from '$env/dynamic/private';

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
		fromName: env.SMTP_FROM_NAME?.trim() || 'Randitervező 2000',
		fromEmail: required('SMTP_FROM_EMAIL', env.SMTP_FROM_EMAIL)
	},
	people: {
		ownerName: required('OWNER_NAME', env.OWNER_NAME),
		ownerEmail: required('OWNER_EMAIL', env.OWNER_EMAIL),
		partnerName: required('PARTNER_NAME', env.PARTNER_NAME),
		partnerEmail: required('PARTNER_EMAIL', env.PARTNER_EMAIL),
		partnerBirthYear: required('PARTNER_BIRTHDAY', env.PARTNER_BIRTHDAY)
	},
	app: {
		name: 'Randitervező 2000',
		baseUrl: required('APP_BASE_URL', env.APP_BASE_URL),
		timezone: 'Europe/Budapest'
	}
} as const;
