import { json } from '@sveltejs/kit';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { db } from '$lib/server/db';
import {
	participants,
	couples,
	dates,
	memories,
	files,
	changelogEntries
} from '$lib/server/db/schema';
import { ilike, or, desc, sql } from 'drizzle-orm';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import type { RequestHandler } from '@sveltejs/kit';

interface SearchResult {
	type: string;
	id: string;
	title: string;
	description: string;
	href: string;
}

export const GET: RequestHandler = async ({ url, cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return json({ error: 'Unauthorized' }, { status: 401 });

	const result = await validateSession(sessionToken);
	if (!result || result.participant.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const permissions = await getAdminPermissions(result.participant.id, result.participant.role);
	if (!hasPermission(permissions, 'users.view') && !hasPermission(permissions, 'content.view')) {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const query = (url.searchParams.get('q') ?? '').trim();
	if (query.length < 2) {
		return json({ results: [] });
	}

	const pattern = `%${query}%`;
	const limit = 8;
	const results: SearchResult[] = [];

	// Users
	if (hasPermission(permissions, 'users.view')) {
		const users = await db
			.select({ id: participants.id, name: participants.name, email: participants.email })
			.from(participants)
			.where(or(ilike(participants.name, pattern), ilike(participants.email, pattern)))
			.orderBy(desc(participants.createdAt))
			.limit(limit);

		for (const user of users) {
			results.push({
				type: 'user',
				id: user.id,
				title: user.name || user.email,
				description: user.email,
				href: `/admin/participants/${user.id}`
			});
		}
	}

	// Couples
	if (hasPermission(permissions, 'couples.view')) {
		const coupleRows = await db
			.select({ id: couples.id, name: couples.name, displayName: couples.displayName })
			.from(couples)
			.where(
				or(
					ilike(couples.name, pattern),
					ilike(couples.displayName, pattern),
					sql`${couples.id}::text ILIKE ${pattern}`
				)
			)
			.orderBy(desc(couples.createdAt))
			.limit(limit);

		for (const couple of coupleRows) {
			results.push({
				type: 'couple',
				id: couple.id,
				title: couple.displayName || couple.name || 'Névtelen pár',
				description: couple.id,
				href: `/admin/couples/${couple.id}`
			});
		}
	}

	// Date boards
	if (hasPermission(permissions, 'content.view')) {
		const dateRows = await db
			.select({ id: dates.id, title: dates.title, status: dates.status })
			.from(dates)
			.where(ilike(dates.title, pattern))
			.orderBy(desc(dates.createdAt))
			.limit(limit);

		for (const date of dateRows) {
			results.push({
				type: 'date',
				id: date.id,
				title: date.title || 'Cím nélküli randi',
				description: date.status,
				href: `/admin/dates/${date.id}`
			});
		}

		// Memories
		const memoryRows = await db
			.select({ id: memories.id, notes: memories.notes })
			.from(memories)
			.where(ilike(memories.notes, pattern))
			.orderBy(desc(memories.createdAt))
			.limit(limit);

		for (const memory of memoryRows) {
			results.push({
				type: 'memory',
				id: memory.id,
				title: memory.notes?.slice(0, 60) || 'Emlék',
				description: 'Emlék',
				href: `/admin/memories/${memory.id}`
			});
		}

		// Files
		const fileRows = await db
			.select({ id: files.id, originalName: files.originalName, mimeType: files.mimeType })
			.from(files)
			.where(ilike(files.originalName, pattern))
			.orderBy(desc(files.createdAt))
			.limit(limit);

		for (const file of fileRows) {
			results.push({
				type: 'file',
				id: file.id,
				title: file.originalName,
				description: file.mimeType,
				href: `/admin/files`
			});
		}
	}

	// Changelog
	if (hasPermission(permissions, 'content.view')) {
		const changelogRows = await db
			.select({
				id: changelogEntries.id,
				title: changelogEntries.title,
				version: changelogEntries.version
			})
			.from(changelogEntries)
			.where(or(ilike(changelogEntries.title, pattern), ilike(changelogEntries.version, pattern)))
			.orderBy(desc(changelogEntries.createdAt))
			.limit(limit);

		for (const entry of changelogRows) {
			results.push({
				type: 'changelog',
				id: entry.id,
				title: entry.title,
				description: entry.version,
				href: `/admin/changelog/${entry.id}`
			});
		}
	}

	return json({ results: results.slice(0, 40) });
};
