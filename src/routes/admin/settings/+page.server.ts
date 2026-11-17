import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission, getAppSettings } from '$lib/server/services/admin';
import { setSetting } from '$lib/server/config/settings';
import { pool } from '$lib/server/db';
import { logger } from '$lib/server/services/logging/logger';
import { setToastCookie } from '$lib/server/services/toast';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'settings.manage');

	const settings = await getAppSettings();

	const { rows: allCouples } = await pool.query(
		`SELECT c.id, c.display_name AS "displayName", c.name, c.settings,
			COALESCE(
				(SELECT string_agg(p.name, ' & ' ORDER BY p.name)
				 FROM participants p WHERE p.couple_id = c.id),
				'—'
			) AS "participantNames"
		 FROM couples c
		 ORDER BY c.created_at DESC`
	);

	return { settings, couples: allCouples };
};

export const actions = {
	updateSettings: async ({ request, locals, cookies }) => {
		requirePermission(locals, 'settings.manage');

		const formData = await request.formData();

		const appName = formData.get('appName')?.toString()?.trim() || 'Togetherly';
		const baseUrl = formData.get('baseUrl')?.toString()?.trim() || '';
		const maxMemoriesPerDate = Number(formData.get('maxMemoriesPerDate')) || 0;
		const maintenanceMode = formData.get('maintenanceMode') === 'true';
		const plusEnabled = formData.get('plusEnabled') === 'true';
		const registrationPaused = formData.get('registrationPaused') === 'true';

		await setSetting('appName', appName);
		await setSetting('baseUrl', baseUrl);
		await setSetting('maxMemoriesPerDate', maxMemoriesPerDate);
		await setSetting('maintenanceMode', maintenanceMode);
		await setSetting('plusEnabled', plusEnabled);
		await setSetting('registrationPaused', registrationPaused);

		logger.audit({
			category: 'Admin',
			event: 'App settings updated',
			userId: locals.participant!.id,
			metadata: { appName, baseUrl, maxMemoriesPerDate, maintenanceMode, registrationPaused }
		});

		setToastCookie(cookies, 'setting_updated');
		throw redirect(303, '/admin/settings');
	},

	updateCoupleOverride: async ({ request, locals }) => {
		requirePermission(locals, 'settings.manage');

		const formData = await request.formData();
		const coupleId = formData.get('coupleId')?.toString();
		const key = formData.get('key')?.toString();
		const valueRaw = formData.get('value')?.toString();

		if (!coupleId || !key) return fail(400, { error: 'Hiányzó adatok.' });

		const { rows } = await pool.query('SELECT settings FROM couples WHERE id = $1', [coupleId]);
		const couple = rows[0];
		const current = (couple?.settings as Record<string, unknown> | null) ?? {};

		if (valueRaw === '' || valueRaw === null) {
			delete current[key];
		} else if (key === 'maxMemoriesPerDate') {
			current[key] = Number(valueRaw) || 0;
		} else if (key === 'maintenanceMode') {
			current[key] = valueRaw === 'true';
		} else {
			current[key] = valueRaw;
		}

		const newSettings = Object.keys(current).length > 0 ? JSON.stringify(current) : null;
		await pool.query('UPDATE couples SET settings = $1, updated_at = $2 WHERE id = $3', [
			newSettings,
			new Date(),
			coupleId
		]);

		logger.audit({
			category: 'Admin',
			event: 'Couple settings updated',
			userId: locals.participant!.id,
			metadata: { coupleId, key, value: valueRaw }
		});

		return { success: true };
	}
} satisfies Actions;
