import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { hasPlusAccess } from '$lib/server/services/entitlements';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentVersion } from '$lib/server/services/version';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.participant) throw redirect(302, '/auth');
	if (!locals.couple) throw redirect(302, locals.isAdmin ? '/auth/choose' : '/create');

	const hasPlus = await hasPlusAccess(locals.couple.id);

	const currentVersion = getCurrentVersion().version;

	const currentRelease = await db
		.select({ id: changelogEntries.id })
		.from(changelogEntries)
		.where(eq(changelogEntries.version, currentVersion))
		.limit(1)
		.then((rows) => rows[0] ?? null);
	const versionUrl = currentRelease ? `/changelog/${currentRelease.id}` : '/changelog';

	let hasUpdate = false;
	let updateUrl: string | null = null;
	try {
		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), 2000);
		const res = await fetch('https://togetherly.hu/api/version', { signal: controller.signal });
		clearTimeout(timeout);
		if (res.ok) {
			const remote = (await res.json()) as {
				latest?: { version?: string; url?: string } | null;
			};
			const remoteVersion = remote?.latest?.version;
			if (remoteVersion && compareVersions(remoteVersion, currentVersion) > 0) {
				hasUpdate = true;
				updateUrl = remote.latest?.url
					? remote.latest.url.startsWith('http')
						? remote.latest.url
						: `https://togetherly.hu${remote.latest.url}`
					: 'https://togetherly.hu/changelog';
			}
		}
	} catch {
		// Network/timeout: silently skip update indicator
	}

	return {
		isAdmin: locals.isAdmin,
		hasPlus,
		version: currentVersion,
		versionUrl,
		hasUpdate,
		updateUrl
	};

	function compareVersions(a: string, b: string): number {
		const pa = a.split('.').map((n) => Number(n) || 0);
		const pb = b.split('.').map((n) => Number(n) || 0);
		const len = Math.max(pa.length, pb.length);
		for (let i = 0; i < len; i++) {
			const x = pa[i] ?? 0;
			const y = pb[i] ?? 0;
			if (x > y) return 1;
			if (x < y) return -1;
		}
		return 0;
	}
};
