import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { christmasAdventProgress, christmasTrees, participants } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const [progressRows, treeRows, coupleParticipants] = await Promise.all([
		db
			.select({
				participantId: christmasAdventProgress.participantId,
				year: christmasAdventProgress.year
			})
			.from(christmasAdventProgress)
			.where(eq(christmasAdventProgress.coupleId, locals.couple.id)),
		db
			.select({ year: christmasTrees.year })
			.from(christmasTrees)
			.where(eq(christmasTrees.coupleId, locals.couple.id)),
		db
			.select({ id: participants.id, name: participants.name })
			.from(participants)
			.where(eq(participants.coupleId, locals.couple.id))
	]);

	const currentYear = new Date().getFullYear();
	const archives = new Map<
		number,
		{ year: number; treeSaved: boolean; openedByParticipant: Map<string, number> }
	>();

	for (const { year } of treeRows) {
		if (year < currentYear) {
			archives.set(year, { year, treeSaved: true, openedByParticipant: new Map() });
		}
	}

	for (const row of progressRows) {
		if (row.year >= currentYear) continue;
		const archive = archives.get(row.year) ?? {
			year: row.year,
			treeSaved: false,
			openedByParticipant: new Map<string, number>()
		};
		archive.openedByParticipant.set(
			row.participantId,
			(archive.openedByParticipant.get(row.participantId) ?? 0) + 1
		);
		archives.set(row.year, archive);
	}

	const participantNames = new Map(
		coupleParticipants.map((participant) => [participant.id, participant.name || 'Tag'])
	);

	return {
		archives: [...archives.values()]
			.sort((a, b) => b.year - a.year)
			.map((archive) => ({
				year: archive.year,
				treeSaved: archive.treeSaved,
				progress: [...archive.openedByParticipant.entries()].map(([participantId, opened]) => ({
					participantId,
					participantName: participantNames.get(participantId) || 'Tag',
					opened
				}))
			}))
	};
};
