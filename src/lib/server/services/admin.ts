import { redirect } from '@sveltejs/kit';
import { db, pool } from '$lib/server/db';
import {
	appSettings,
	couples,
	participants,
	dates,
	memories,
	photos,
	dateResponses,
	couplePreferences,
	sessions,
	verificationCodes,
	adminRoles,
	participantAdminRoles
} from '$lib/server/db/schema';
import { eq, inArray, and } from 'drizzle-orm';
import { config } from '../config/env';
import { logger } from './logging/logger';

// ─── Admin Guard ────────────────────────────────────────────────────────────

export function requireAdmin(isAdmin: boolean): void {
	if (!isAdmin) throw redirect(302, '/');
}

// ─── Auto-promote on signup ─────────────────────────────────────────────────

export function isAdminEmail(email: string): boolean {
	if (!config.admin.email) return false;
	return email.toLowerCase().trim() === config.admin.email;
}

// ─── App Settings CRUD ──────────────────────────────────────────────────────

export type AppSettings = {
	maxMemoriesPerDate: number;
	maintenanceMode: boolean;
	appName: string;
	baseUrl: string;
	plusEnabled: boolean;
	registrationPaused: boolean;
};

const DEFAULTS: AppSettings = {
	maxMemoriesPerDate: 0,
	maintenanceMode: false,
	appName: 'Togetherly',
	baseUrl: '',
	plusEnabled: true,
	registrationPaused: false
};

export async function getAppSettings(): Promise<AppSettings> {
	const { rows } = await pool.query('SELECT key, value FROM app_settings');
	const map = new Map(rows.map((r: Record<string, unknown>) => [r.key, r.value]));
	return {
		maxMemoriesPerDate: Number(map.get('maxMemoriesPerDate') ?? DEFAULTS.maxMemoriesPerDate),
		maintenanceMode: map.get('maintenanceMode') === 'true',
		appName: String(map.get('appName') ?? DEFAULTS.appName),
		baseUrl: String(map.get('baseUrl') ?? DEFAULTS.baseUrl),
		plusEnabled: map.get('plusEnabled') !== 'false',
		registrationPaused: map.get('registrationPaused') === 'true'
	};
}

export async function updateAppSetting(key: string, value: unknown): Promise<void> {
	const textValue = String(value);
	const now = new Date();

	try {
		await pool.query(
			`INSERT INTO app_settings (key, value, updated_at)
			 VALUES ($1, $2, $3)
			 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
			[key, textValue, now]
		);
	} catch (err: unknown) {
		const error = err instanceof Error ? err : new Error(String(err));
		logger.error({
			category: 'Admin',
			event: 'updateAppSetting failed',
			metadata: { settingKey: key },
			error
		});
		throw error;
	}

	logger.info({ category: 'Admin', event: 'App setting updated', metadata: { settingKey: key } });
}

// ─── Per-Couple Settings ────────────────────────────────────────────────────

export async function getEffectiveSettingForCouple<T>(
	key: keyof AppSettings,
	coupleId: string | null,
	fallback: T
): Promise<T> {
	if (!coupleId) return fallback;

	const rows = await db.select().from(appSettings).where(eq(appSettings.key, key)).limit(1);
	const appValue = rows[0]?.value;

	// For now, per-couple overrides use the couple.settings jsonb column
	// This function checks app_settings as the global default
	if (appValue !== undefined && appValue !== null) {
		const parsed = JSON.parse(String(appValue));
		return (parsed as T) ?? fallback;
	}

	return fallback;
}

// ─── Cascade Delete ─────────────────────────────────────────────────────────

export async function deleteCoupleCascade(coupleId: string): Promise<void> {
	const coupleDateIds = (
		await db.select({ id: dates.id }).from(dates).where(eq(dates.coupleId, coupleId))
	).map((d) => d.id);

	if (coupleDateIds.length > 0) {
		const memoryIds = (
			await db
				.select({ id: memories.id })
				.from(memories)
				.where(inArray(memories.dateId, coupleDateIds))
		).map((m) => m.id);

		if (memoryIds.length > 0) {
			await db.delete(photos).where(inArray(photos.memoryId, memoryIds));
			await db.delete(memories).where(inArray(memories.id, memoryIds));
		}

		await db.delete(dateResponses).where(inArray(dateResponses.dateId, coupleDateIds));
		await db.delete(dates).where(eq(dates.coupleId, coupleId));
	}

	await db.delete(couplePreferences).where(eq(couplePreferences.coupleId, coupleId));

	const coupleParticipantIds = (
		await db
			.select({ id: participants.id })
			.from(participants)
			.where(eq(participants.coupleId, coupleId))
	).map((p) => p.id);

	if (coupleParticipantIds.length > 0) {
		await db.delete(sessions).where(inArray(sessions.participantId, coupleParticipantIds));
		await db
			.delete(verificationCodes)
			.where(inArray(verificationCodes.participantId, coupleParticipantIds));
		await db.delete(participants).where(eq(participants.coupleId, coupleId));
	}

	await db.delete(couples).where(eq(couples.id, coupleId));

	logger.info({ category: 'Admin', event: 'Couple cascade-deleted', metadata: { coupleId } });
}

export async function deleteParticipantCascade(participantId: string): Promise<void> {
	const [participant] = await db
		.select({ coupleId: participants.coupleId })
		.from(participants)
		.where(eq(participants.id, participantId))
		.limit(1);

	await db.delete(sessions).where(eq(sessions.participantId, participantId));
	await db.delete(verificationCodes).where(eq(verificationCodes.participantId, participantId));
	await db.delete(couplePreferences).where(eq(couplePreferences.participantId, participantId));
	await db.delete(participants).where(eq(participants.id, participantId));

	if (participant?.coupleId) {
		await deleteCoupleCascade(participant.coupleId);
	}

	logger.info({
		category: 'Admin',
		event: 'Participant cascade-deleted',
		metadata: { participantId }
	});
}

// ─── Roles & Permissions ────────────────────────────────────────────────────

export const ALL_ADMIN_PERMISSIONS = [
	'users.view',
	'users.edit',
	'users.suspend',
	'couples.view',
	'couples.manage',
	'content.view',
	'content.moderate',
	'analytics.view',
	'audit.view',
	'notifications.manage',
	'system.view',
	'settings.manage',
	'admins.manage'
] as const;

export type AdminPermission = (typeof ALL_ADMIN_PERMISSIONS)[number];

export async function getAdminPermissions(
	participantId: string,
	role: string | null = null
): Promise<string[]> {
	const rows = await db
		.select({ permissions: adminRoles.permissions })
		.from(participantAdminRoles)
		.innerJoin(adminRoles, eq(participantAdminRoles.roleId, adminRoles.id))
		.where(eq(participantAdminRoles.participantId, participantId));

	const permissions = new Set<string>();
	for (const row of rows) {
		const list = Array.isArray(row.permissions) ? row.permissions : [];
		for (const permission of list) permissions.add(String(permission));
	}

	// Backward compatibility for admins promoted before RBAC existed.
	if (permissions.size === 0 && role === 'admin') {
		return [...ALL_ADMIN_PERMISSIONS];
	}

	return [...permissions];
}

export function hasPermission(permissions: string[], permission: string): boolean {
	return permissions.includes(permission) || permissions.includes('*');
}

export function requirePermission(locals: App.Locals, permission: string): void {
	if (!locals.isAdmin) throw redirect(302, '/');
	if (!hasPermission(locals.adminPermissions ?? [], permission)) {
		throw redirect(302, '/admin');
	}
}

export async function assignAdminRole(participantId: string, roleName: string): Promise<void> {
	const [role] = await db
		.select({ id: adminRoles.id })
		.from(adminRoles)
		.where(eq(adminRoles.name, roleName))
		.limit(1);

	if (!role) throw new Error(`Unknown admin role: ${roleName}`);

	await db
		.insert(participantAdminRoles)
		.values({ participantId, roleId: role.id })
		.onConflictDoNothing();
}

export async function removeAdminRole(participantId: string, roleName: string): Promise<void> {
	const [role] = await db
		.select({ id: adminRoles.id })
		.from(adminRoles)
		.where(eq(adminRoles.name, roleName))
		.limit(1);

	if (!role) return;

	await db
		.delete(participantAdminRoles)
		.where(
			and(
				eq(participantAdminRoles.participantId, participantId),
				eq(participantAdminRoles.roleId, role.id)
			)
		);
}
