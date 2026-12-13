import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasPreferences } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant) return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const [row] = await db
		.select()
		.from(christmasPreferences)
		.where(eq(christmasPreferences.participantId, locals.participant.id))
		.limit(1);
	return json({ preferences: row ?? null });
};

export const PUT: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant) return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = await request.json();
	const allowedModes = ['auto', 'enabled', 'disabled'];
	const mode = allowedModes.includes(body.mode) ? body.mode : 'auto';
	const clampVolume = (value: unknown, fallback: number) =>
		typeof value === 'number' ? Math.max(0, Math.min(100, Math.round(value))) : fallback;
	const values = {
		mode,
		snowfall: typeof body.snowfall === 'boolean' ? body.snowfall : true,
		decorations: typeof body.decorations === 'boolean' ? body.decorations : true,
		fairyLights: typeof body.fairyLights === 'boolean' ? body.fairyLights : true,
		soundEffects: typeof body.soundEffects === 'boolean' ? body.soundEffects : true,
		backgroundMusic: typeof body.backgroundMusic === 'boolean' ? body.backgroundMusic : false,
		magicParticles: typeof body.magicParticles === 'boolean' ? body.magicParticles : false,
		animations: typeof body.animations === 'boolean' ? body.animations : true,
		countdown: typeof body.countdown === 'boolean' ? body.countdown : false,
		musicVolume: clampVolume(body.musicVolume, 35),
		sfxVolume: clampVolume(body.sfxVolume, 70),
		christmasNotifications:
			typeof body.christmasNotifications === 'boolean' ? body.christmasNotifications : true,
		quietHoursStart:
			typeof body.quietHoursStart === 'string' ? body.quietHoursStart.slice(0, 5) : '22:00',
		quietHoursEnd:
			typeof body.quietHoursEnd === 'string' ? body.quietHoursEnd.slice(0, 5) : '08:00',
		introSeen: typeof body.introSeen === 'boolean' ? body.introSeen : false
	};
	await db
		.insert(christmasPreferences)
		.values({ participantId: locals.participant.id, ...values })
		.onConflictDoUpdate({
			target: christmasPreferences.participantId,
			set: { ...values, updatedAt: new Date() }
		});
	return json({ preferences: values });
};
