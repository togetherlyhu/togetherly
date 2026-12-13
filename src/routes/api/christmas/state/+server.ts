import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { appSettings } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

function budapestDate(date: Date) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: 'Europe/Budapest',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric'
	}).formatToParts(date);
	const year = Number(parts.find((p) => p.type === 'year')?.value);
	const month = Number(parts.find((p) => p.type === 'month')?.value);
	const day = Number(parts.find((p) => p.type === 'day')?.value);
	return { year, month, day, value: month * 100 + day };
}

export const GET: RequestHandler = async ({ locals }) => {
	let globalMode = 'auto';
	try {
		const [setting] = await db
			.select({ value: appSettings.value })
			.from(appSettings)
			.where(eq(appSettings.key, 'christmasMode'))
			.limit(1);
		globalMode =
			setting?.value === 'enabled' || setting?.value === 'disabled' ? setting.value : 'auto';
	} catch {
		globalMode = 'auto';
	}
	const now = new Date();
	const date = budapestDate(now);
	const automatic = date.value >= 1115 || date.value <= 106;
	return json({
		automatic,
		globalMode,
		date,
		authenticated: Boolean(locals.participant),
		adventAvailable: date.month === 12 && date.day >= 1 && date.day <= 24
	});
};
