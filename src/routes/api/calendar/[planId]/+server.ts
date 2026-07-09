import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { datePlans } from '$lib/server/db/schema';

export async function GET({ params }) {
	const { planId } = params;

	const row = await db
		.select({ icsContent: datePlans.icsContent })
		.from(datePlans)
		.where(eq(datePlans.id, planId))
		.limit(1);

	if (!row.length || !row[0].icsContent) {
		return new Response('Nem található naptárbejegyzés.', { status: 404 });
	}

	return new Response(row[0].icsContent, {
		headers: {
			'Content-Type': 'text/calendar; charset=utf-8',
			'Content-Disposition': `attachment; filename="randi-${planId.slice(0, 8)}.ics"`
		}
	});
}
