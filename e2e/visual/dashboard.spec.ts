import { test, expect } from '@playwright/test';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Pool } from 'pg';

function loadDatabaseUrl(): string {
	if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
	const env = readFileSync('.env', 'utf8');
	const line = env.split(/\r?\n/).find((entry) => entry.startsWith('DATABASE_URL='));
	if (!line) throw new Error('DATABASE_URL is missing');
	return line.slice('DATABASE_URL='.length).replace(/^['"]|['"]$/g, '');
}

async function createVisualLogin(): Promise<{
	participantId: string;
	code: string;
	codeHash: string;
	pool: Pool;
}> {
	const pool = new Pool({ connectionString: loadDatabaseUrl() });
	const { rows } = await pool.query<{ id: string }>(`
		SELECT participants.id
		FROM participants
		INNER JOIN couples ON couples.id = participants.couple_id
		WHERE participants.couple_id IS NOT NULL
		ORDER BY participants.created_at ASC
		LIMIT 1
	`);
	if (!rows[0]) throw new Error('No existing couple participant available for visual testing');
	const code = String(100000 + (parseInt(randomBytes(3).toString('hex'), 16) % 900000));
	const codeHash = createHash('sha256').update(code).digest('hex');
	await pool.query(
		`INSERT INTO verification_codes (participant_id, code_hash, expires_at, created_at)
		 VALUES ($1, $2, NOW() + INTERVAL '10 minutes', NOW())`,
		[rows[0].id, codeHash]
	);
	return { participantId: rows[0].id, code, codeHash, pool };
}

test('Together destinations fit the dashboard on desktop and mobile', async ({
	page
}, testInfo) => {
	test.setTimeout(90_000);
	const login = await createVisualLogin();
	let sessionToken: string | undefined;
	const wishlistTitles: string[] = [];
	try {
		await page.goto(`/auth/verify?participantId=${login.participantId}`, {
			waitUntil: 'networkidle'
		});
		await page.locator('input[name="code"]').fill(login.code);
		await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15_000 });
		sessionToken = (await page.context().cookies()).find(
			(cookie) => cookie.name === 'togetherly_session'
		)?.value;
		const introSkip = page.getByRole('button', { name: 'Kihagyom' });
		if (await introSkip.isVisible()) await introSkip.click();
		const dashboardBanner = page.locator('.dashboard-banner');
		await expect(dashboardBanner).toBeVisible();
		await expect(dashboardBanner.locator('.banner-title-row h1')).toBeVisible();
		await expect
			.poll(() =>
				page
					.locator('.dashboard-stat')
					.first()
					.evaluate((card) => getComputedStyle(card).position)
			)
			.toBe('relative');
		await expect
			.poll(() =>
				page
					.locator('.dashboard-feature')
					.first()
					.evaluate((card) => getComputedStyle(card).display)
			)
			.toBe('flex');
		const coverImage = dashboardBanner.locator('.dashboard-banner-image');
		if (await coverImage.count()) {
			await expect
				.poll(() => coverImage.evaluate((image) => (image as HTMLImageElement).naturalWidth))
				.toBeGreaterThan(0);
		} else {
			await expect(
				dashboardBanner.getByRole('link', { name: 'Borítókép hozzáadása' })
			).toBeVisible();
		}
		const galleryDescription = await page.locator('.feature-gallery p').textContent();
		const dashboardGalleryCount = Number.parseInt(galleryDescription?.match(/^\d+/)?.[0] ?? '', 10);
		expect(Number.isFinite(dashboardGalleryCount)).toBe(true);
		await expect(page.locator('.recent-memory-item')).toHaveCount(
			Math.min(2, dashboardGalleryCount)
		);
		await page.goto('/dashboard/gallery', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText(`${dashboardGalleryCount} fájl`, { exact: true })).toBeVisible();

		const christmasPreferences = {
			mode: 'enabled',
			snowfall: true,
			decorations: false,
			fairyLights: true,
			soundEffects: true,
			backgroundMusic: false,
			magicParticles: false,
			animations: true,
			countdown: false,
			musicVolume: 35,
			sfxVolume: 70,
			christmasNotifications: true,
			quietHoursStart: '22:00',
			quietHoursEnd: '08:00',
			introSeen: true
		};
		const preferencesEndpoint = '**/api/christmas/preferences';
		await page.route(preferencesEndpoint, async (route) => {
			if (route.request().method() === 'GET') {
				await route.fulfill({ json: { preferences: christmasPreferences } });
				return;
			}
			await route.fulfill({ json: { preferences: route.request().postDataJSON() } });
		});
		await page.goto('/dashboard/settings', { waitUntil: 'domcontentloaded' });
		const fairyLightsToggle = page.getByRole('checkbox', { name: 'Arany fényfüzér' });
		const fairyLightsLayer = page.locator('.christmas-lights-layer');
		await expect(fairyLightsToggle).toBeChecked();
		await expect(fairyLightsLayer).toBeVisible();
		await fairyLightsToggle.click();
		await expect(fairyLightsLayer).toHaveCount(0);
		await fairyLightsToggle.click();
		await expect(fairyLightsLayer).toBeVisible();
		await page.unroute(preferencesEndpoint);

		await page.goto('/dashboard/together/archive', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: 'Ünnepi archívum', exact: true })).toBeVisible();
		const archivedTreeUpdate = await page.request.put('/api/christmas/tree', {
			data: { year: new Date().getFullYear() - 1, state: { garland: false } }
		});
		expect(archivedTreeUpdate.status()).toBe(400);

		await page.goto('/dashboard/plans', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: 'Közös tervek', exact: true })).toBeVisible();
		await expect(page.getByRole('link', { name: /Ötletek/ })).toBeVisible();
		await page.goto('/dashboard/together', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: 'Együtt', exact: true })).toBeVisible();
		await expect(page.locator('.christmas-experience .loading-panel')).toBeHidden({
			timeout: 15_000
		});

		await page.goto('/dashboard/together?seasonal=true', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(/\/dashboard\/together$/);
		const christmasExperience = page.locator('.christmas-experience');
		await expect(christmasExperience.locator('.loading-panel')).toBeHidden({ timeout: 15_000 });
		const navigation = page.getByRole('navigation', { name: 'Karácsonyi élmények' });
		await navigation.getByRole('button', { name: 'Kívánságok', exact: true }).click();
		const title = `visual-test-${randomBytes(8).toString('hex')}`;
		const editedTitle = `${title}-edited`;
		wishlistTitles.push(title, editedTitle);
		await page.locator('#christmas-wish').fill(title);
		await page.getByRole('button', { name: 'Hozzáadás', exact: true }).click();
		const wishlistItem = page.locator('.wish-item').filter({ hasText: title });
		await expect(wishlistItem).toBeVisible();
		await wishlistItem.getByRole('button', { name: 'Szerkesztés' }).click();
		await wishlistItem.getByLabel('Kívánság módosítása').fill(editedTitle);
		await wishlistItem.getByRole('button', { name: 'Mentés' }).click();
		await expect(wishlistItem).toContainText(editedTitle);
		await wishlistItem.getByRole('button', { name: 'Törlés' }).click();
		await expect(wishlistItem).toHaveCount(0);

		for (const tab of ['Advent', 'Ajándékok', 'Kihívás', 'Kívánságok', 'Levelek', 'Emlékek']) {
			await navigation.getByRole('button', { name: tab, exact: true }).click();
			await expect(christmasExperience.locator('.feature-card.full-view')).toBeVisible();
		}
		await page.reload({ waitUntil: 'networkidle' });
		await expect(page.locator('.christmas-experience .loading-panel')).toBeHidden({
			timeout: 15_000
		});
		await expect(page.locator('.christmas-experience')).toBeVisible();
		await page.evaluate(() => window.scrollTo(0, 0));

		const layout = await page.evaluate(() => {
			const section = document.querySelector<HTMLElement>('.christmas-experience');
			const hero = document.querySelector<HTMLElement>('.christmas-hero');
			const navigation = document.querySelector<HTMLElement>('.experience-nav');
			const root = document.documentElement;
			const sectionRect = section?.getBoundingClientRect();
			const heroRect = hero?.getBoundingClientRect();
			return {
				sectionExists: Boolean(section),
				horizontalOverflow: root.scrollWidth > root.clientWidth,
				sectionRect: sectionRect
					? { left: sectionRect.left, right: sectionRect.right, width: sectionRect.width }
					: null,
				heroRect: heroRect
					? { left: heroRect.left, right: heroRect.right, width: heroRect.width }
					: null,
				navigationExists: Boolean(navigation),
				navigationItemCount: navigation?.querySelectorAll('button').length ?? 0
			};
		});

		expect(layout.sectionExists).toBe(true);
		expect(layout.horizontalOverflow).toBe(false);
		expect(layout.sectionRect).not.toBeNull();
		expect(layout.heroRect).not.toBeNull();
		expect(layout.heroRect!.width).toBeGreaterThan(0);
		expect(layout.heroRect!.left).toBeGreaterThanOrEqual(0);
		expect(layout.heroRect!.right).toBeLessThanOrEqual(page.viewportSize()!.width);
		expect(layout.navigationExists).toBe(true);
		expect(layout.navigationItemCount).toBe(7);

		if (testInfo.project.name === 'desktop') {
			const darkIsActive = await page
				.locator('html')
				.evaluate((element) => element.classList.contains('dark'));
			if (!darkIsActive) {
				await page.getByRole('button', { name: 'Sötét téma bekapcsolása' }).click();
			}
			const seasonalSurface = await page
				.locator('.feature-card')
				.first()
				.evaluate((element) => {
					const probe = document.createElement('div');
					probe.style.backgroundColor = 'var(--surface-2)';
					document.body.append(probe);
					const expected = getComputedStyle(probe).backgroundColor;
					probe.remove();
					return { actual: getComputedStyle(element).backgroundColor, expected };
				});
			expect(seasonalSurface.actual).toBe(seasonalSurface.expected);

			const dismissToasts = page.getByRole('button', { name: 'Értesítés bezárása' });
			while (await dismissToasts.count()) await dismissToasts.first().click();
			await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });

			const selectTheme = async (dark: boolean) => {
				const darkIsActive = await page
					.locator('html')
					.evaluate((element) => element.classList.contains('dark'));
				if (darkIsActive !== dark) {
					await page
						.getByRole('button', {
							name: darkIsActive ? 'Világos téma bekapcsolása' : 'Sötét téma bekapcsolása'
						})
						.click();
				}
				await expect
					.poll(() =>
						page.locator('html').evaluate((element) => element.classList.contains('dark'))
					)
					.toBe(dark);
			};

			await selectTheme(false);
			await page.screenshot({
				path: testInfo.outputPath('dashboard-light.png'),
				fullPage: true,
				animations: 'disabled'
			});
			await selectTheme(true);
			const darkStat = await page
				.locator('.dashboard-stat')
				.first()
				.evaluate((card) => {
					const icon = card.querySelector('.stat-icon');
					return {
						decorationOpacity: Number(getComputedStyle(card, '::after').opacity),
						iconBackground: icon ? getComputedStyle(icon).backgroundColor : ''
					};
				});
			const darkFeatureIconBackground = await page
				.locator('.feature-card-icon')
				.first()
				.evaluate((icon) => getComputedStyle(icon).backgroundColor);
			expect(darkStat.decorationOpacity).toBeLessThan(0.2);
			expect(darkStat.iconBackground).not.toContain('rgba(255, 255, 255');
			expect(darkFeatureIconBackground).not.toContain('rgba(255, 255, 255');
			await page.screenshot({
				path: testInfo.outputPath('dashboard-dark.png'),
				fullPage: true,
				animations: 'disabled'
			});
		} else {
			await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
			await page.screenshot({
				path: testInfo.outputPath(`dashboard-${testInfo.project.name}.png`),
				fullPage: true,
				animations: 'disabled'
			});
		}
	} finally {
		await login.pool.query('DELETE FROM verification_codes WHERE code_hash = $1', [login.codeHash]);
		if (wishlistTitles.length) {
			await login.pool.query(
				'DELETE FROM christmas_wishlist_items WHERE owner_id = $1 AND title = ANY($2::text[])',
				[login.participantId, wishlistTitles]
			);
		}
		if (sessionToken) {
			const sessionHash = createHash('sha256').update(sessionToken).digest('hex');
			await login.pool.query('DELETE FROM sessions WHERE token_hash = $1', [sessionHash]);
		}
		await login.pool.end();
	}
});
