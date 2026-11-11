import { db } from '$lib/server/db';
import { couples } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { getAppSettings, type AppSettings } from '../services/admin';
import { config, updateConfigAppUrl } from './env';
import { dev } from '$app/environment';
import { logger } from '../services/logging/logger';

// ─── App-wide Settings ──────────────────────────────────────────────────────

let cachedSettings: AppSettings | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 60_000;

async function loadSettings(): Promise<AppSettings> {
	const now = Date.now();
	if (cachedSettings && now < cacheExpiry) return cachedSettings;

	cachedSettings = await getAppSettings();
	cacheExpiry = now + CACHE_TTL_MS;

	if (!dev && cachedSettings.baseUrl) {
		updateConfigAppUrl(cachedSettings.baseUrl);
	}

	return cachedSettings;
}

export async function getSetting<K extends keyof AppSettings>(key: K): Promise<AppSettings[K]> {
	const settings = await loadSettings();
	return settings[key];
}

export async function getBaseUrl(): Promise<string> {
	if (dev) return 'http://localhost:5173';
	const dbUrl = await getSetting('baseUrl');
	return dbUrl || config.app.baseUrl;
}

export async function setSetting<K extends keyof AppSettings>(
	key: K,
	value: AppSettings[K]
): Promise<void> {
	const { updateAppSetting } = await import('../services/admin');
	await updateAppSetting(key, value);
	cachedSettings = null;

	if (key === 'baseUrl' && typeof value === 'string') {
		updateConfigAppUrl(value || config.app.baseUrl);
	}
}

// ─── Per-Couple Overrides ───────────────────────────────────────────────────

interface CoupleSettings {
	maxMemoriesPerDate?: number;
	maintenanceMode?: boolean;
	[key: string]: unknown;
}

export async function getSettingForCouple<K extends keyof AppSettings>(
	key: K,
	coupleId: string
): Promise<AppSettings[K]> {
	const [couple] = await db
		.select({ settings: couples.settings })
		.from(couples)
		.where(eq(couples.id, coupleId))
		.limit(1);

	const overrides = (couple?.settings as CoupleSettings | null) ?? {};
	if (key in overrides) {
		return overrides[key] as AppSettings[K];
	}

	return getSetting(key);
}

export async function setCoupleSettingOverride(
	coupleId: string,
	key: string,
	value: unknown
): Promise<void> {
	const [couple] = await db
		.select({ settings: couples.settings })
		.from(couples)
		.where(eq(couples.id, coupleId))
		.limit(1);

	const current = (couple?.settings as Record<string, unknown> | null) ?? {};
	const updated = { ...current, [key]: value };

	await db
		.update(couples)
		.set({ settings: updated, updatedAt: new Date() })
		.where(eq(couples.id, coupleId));

	logger.info({
		category: 'Admin',
		event: 'Couple setting override',
		metadata: { coupleId, settingKey: key }
	});
}

export async function clearCoupleSettingOverride(coupleId: string, key: string): Promise<void> {
	const [couple] = await db
		.select({ settings: couples.settings })
		.from(couples)
		.where(eq(couples.id, coupleId))
		.limit(1);

	const current = (couple?.settings as Record<string, unknown> | null) ?? {};
	delete current[key];

	await db
		.update(couples)
		.set({ settings: Object.keys(current).length > 0 ? current : null, updatedAt: new Date() })
		.where(eq(couples.id, coupleId));

	logger.info({
		category: 'Admin',
		event: 'Couple setting override cleared',
		metadata: { coupleId, settingKey: key }
	});
}
