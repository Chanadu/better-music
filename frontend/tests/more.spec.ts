import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { albums, artist, bounds, mockLibrary } from './support/library';

test('shows five-star stats and updates them for the selected listening period', async ({ page }) => {
	const now = new Date().toISOString();
	await mockLibrary(page, [
		{ ...albums[0], listened_at: now },
		{ ...albums[1], listened_at: '2020-01-01T12:00:00Z' },
		{ ...albums[2], rating: null, listened_at: now },
		{ ...albums[3], rating: null, listened: false, listened_at: null },
	]);
	await page.goto('/more');

	const library = page.getByRole('region', { name: 'Your library' });
	const support = page.getByRole('region', { name: 'Data & support' });
	const chart = library.getByRole('figure');

	await expect(chart.getByRole('listitem')).toHaveCount(5);
	await expect(chart.getByTitle('4 stars, 1 album')).toBeVisible();
	await expect(library.getByText('4.5/5')).toBeVisible();
	expect((await bounds(support)).x).toBeGreaterThan((await bounds(library)).x);

	const period = library.getByRole('group', { name: 'Listening period' });
	await expect(period.getByRole('button')).toHaveCount(3);
	await expect(period.getByRole('button', { name: 'All time' })).toBeVisible();
	await expect(period.getByRole('button', { name: 'This year' })).toBeVisible();
	await expect(library.getByRole('button', { name: /Choose listening period/ })).toHaveCount(0);
	const month = period.getByRole('button', { name: 'This month', exact: true });
	await month.click();
	await expect(month).toHaveAttribute('aria-pressed', 'true');
	await expect(chart.getByTitle('4 stars, 0 albums')).toBeVisible();
	await expect(chart.getByTitle('5 stars, 1 album')).toBeVisible();
	await expect(library.getByText('5.0/5')).toBeVisible();
});

test.describe('on a touchscreen', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test('stacks the page and shows sync and account actions without expanding sections', async ({ page }) => {
		await mockLibrary(page, albums);
		await page.route('**/api/account', (route) => route.fulfill({ json: { email: 'listener@example.com' } }));
		await page.goto('/more');

		const library = page.getByRole('region', { name: 'Your library' });
		const support = page.getByRole('region', { name: 'Data & support' });
		await expect(library.getByRole('figure')).toBeVisible();
		expect((await bounds(support)).y).toBeGreaterThan((await bounds(library)).y);
		await expect(library.getByRole('button', { name: 'This year' })).toHaveCount(0);
		await library.getByRole('button', { name: 'Choose listening period, All time' }).tap();
		const year = library.getByRole('button', { name: 'This year', exact: true });
		await year.tap();
		await expect(year).toHaveAttribute('aria-pressed', 'true');
		const closePeriod = library.getByRole('button', { name: 'Close listening period' });
		await expect(closePeriod.locator('..')).toHaveCSS('transition-property', 'width');
		await closePeriod.tap();

		const sync = support.getByRole('region', { name: 'Library sync' });
		const status = sync.getByRole('status');
		await expect(status).toHaveText('Library is up to date');
		await status.tap();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(sync.getByRole('button')).toHaveCount(1);
		await expect(sync.getByRole('button', { name: 'Sync now' })).toBeVisible();
		const account = support.getByRole('region', { name: 'Personal details' });
		await expect(account.getByRole('button', { name: 'Change email address' })).toBeVisible();
		await expect(account.getByRole('button', { name: 'Change password' })).toBeVisible();
		await expect(account.getByRole('button', { name: 'Sign out' })).toBeVisible();
		await expect(account.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();

		const importButton = await bounds(support.getByRole('button', { name: 'Import library' }));
		const exportButton = await bounds(support.getByRole('button', { name: 'Export library' }));
		expect(importButton.y).toBe(exportButton.y);
		expect(exportButton.x).toBeGreaterThan(importButton.x);

		const about = support.getByRole('button', { name: 'About' });
		expect((await bounds(about)).y).toBeGreaterThan((await bounds(account)).y);
		await about.evaluate((button) => {
			const panel = button.closest<HTMLElement>('[data-library-scroll]');
			if (!panel) throw new Error('Expected a mobile scroll panel');
			panel.scrollTop = panel.scrollHeight;
		});
		const dock = page.getByRole('navigation', { name: 'Library' });
		const bottomGap = (await bounds(dock)).y - ((await bounds(about)).y + (await bounds(about)).height);
		expect(bottomGap).toBeGreaterThanOrEqual(0);
		expect(bottomGap).toBeLessThanOrEqual(16);
		await about.tap();
		await expect(page.getByRole('dialog')).toBeVisible();
	});
});

test('manual sync stops if the session changes after it checks pending edits', async ({ page }) => {
	await mockLibrary(page, albums);
	await page.goto('/more');

	const sync = page.getByRole('region', { name: 'Library sync' });
	await expect(sync.getByRole('status')).toHaveText('Library is up to date');
	await page.evaluate(() => {
		const locks = navigator.locks;
		const request = locks.request;
		locks.request = (async (name: string, ...args: unknown[]) => {
			const result = await Reflect.apply(request, locks, [name, ...args]);
			// Pending checks return data. The cleanup lock completes without a value.
			if (name.startsWith('better-music-local-library:') && result === undefined)
				localStorage.removeItem('betterMusicUserId');
			return result;
		}) as typeof locks.request;
	});

	await sync.getByRole('button', { name: 'Sync now' }).click();
	await expect(page.getByRole('alert').filter({ hasText: 'Account changed' })).toBeVisible();
});

test('closing the mobile export sheet keeps More open and allows another export', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.addInitScript(() => {
		let attempts = 0;
		Object.defineProperty(navigator, 'canShare', { value: () => true });
		Object.defineProperty(navigator, 'share', {
			value: async ({ files }: ShareData) => {
				if (files?.[0]?.type !== 'application/json') throw new Error('Expected a JSON export');
				if (++attempts === 1) {
					window.dispatchEvent(new Event('focus'));
					throw new DOMException('Share cancelled', 'AbortError');
				}
				if (attempts === 2) throw new Error('Could not share the export');
			},
		});
	});
	await mockLibrary(page, albums);
	await page.goto('/more');
	await expect(page.getByTitle('5 stars, 1 album')).toBeVisible();

	const navigations: string[] = [];
	page.on('framenavigated', (frame) => {
		if (frame === page.mainFrame()) navigations.push(frame.url());
	});
	await page.getByRole('button', { name: 'Export library' }).click();
	const dialog = page.getByRole('dialog', { name: 'Export library' });
	const exportButton = dialog.getByRole('button', { name: 'Export library' });
	await exportButton.click();
	await expect(exportButton).toBeEnabled();
	await expect(dialog.getByText('Share cancelled')).toHaveCount(0);
	await expect(dialog.getByText('Library exported')).toHaveCount(0);
	await exportButton.click();
	await expect(dialog.getByRole('alert')).toHaveText('Could not share the export');
	await dialog.getByRole('button', { name: 'Retry export' }).click();
	await expect(dialog.getByRole('status')).toContainText('Library exported');
	await expect(dialog.getByRole('status')).toContainText('better-music-library');
	await dialog.getByRole('button', { name: 'Done' }).click();
	await expect(dialog).toBeHidden();
	expect(navigations).toEqual([]);
});

test('keeps import validation and JSON export available from the settings rows', async ({ page }) => {
	await mockLibrary(page, albums);
	await page.goto('/more');

	await expect(page.getByRole('figure').getByTitle('5 stars, 1 album')).toBeVisible();

	await page.getByRole('button', { name: 'Import library' }).click();
	const warning = page.getByRole('dialog', { name: 'Overwrite matching library records?' });
	await expect(warning.getByText(/overwrites matching artists by name/)).toBeVisible();
	await warning.getByRole('button', { name: 'Cancel' }).click();
	await expect(warning).toBeHidden();
	await page.getByRole('button', { name: 'Import library' }).click();
	const chooserPromise = page.waitForEvent('filechooser');
	await warning.getByRole('button', { name: 'Choose file' }).click();
	const chooser = await chooserPromise;
	await chooser.setFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{') });
	await expect(page.getByRole('alert').filter({ hasText: /JSON/i })).toBeVisible();
	await expect(page.getByText('Library imported', { exact: true })).toHaveCount(0);

	await page.getByRole('button', { name: 'Export library' }).click();
	const exportDialog = page.getByRole('dialog', { name: 'Export library' });
	await expect(exportDialog.getByText('Included in your export')).toBeVisible();
	const downloadPromise = page.waitForEvent('download');
	await exportDialog.getByRole('button', { name: 'Export library' }).click();
	const download = await downloadPromise;
	expect(download.suggestedFilename()).toMatch(/^better-music-library-\d{4}-\d{2}-\d{2}\.json$/);
	await expect(page.getByRole('status').filter({ hasText: 'Library downloaded' })).toContainText(
		download.suggestedFilename(),
	);
	const path = await download.path();
	expect(JSON.parse(await readFile(path, 'utf8'))).toMatchObject({
		format_version: 3,
		library: { albums: expect.arrayContaining([expect.objectContaining({ id: albums[0].id, rating: 5 })]) },
	});
});

for (const mobile of [false, true]) {
	test(`rating bars open exact album results on ${mobile ? 'mobile' : 'desktop'}`, async ({ page }) => {
		await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 });
		const recent = new Date().toISOString();
		await mockLibrary(page, [
			{ ...albums[0], listened_at: recent },
			{ ...albums[1], rating: 5, listened_at: '2020-01-01' },
			{ ...albums[2], listened_at: recent },
		]);
		await page.goto('/more');

		if (mobile) await page.getByRole('button', { name: 'Choose listening period, All time' }).click();
		await page.getByRole('button', { name: 'This month', exact: true }).click();
		if (mobile) await page.getByRole('button', { name: 'Close listening period' }).click();
		const bar = page.getByRole('link', { name: 'View 1 album rated 5 stars', exact: true });
		await bar.focus();
		await bar.press('Enter');

		await expect(page).toHaveURL(/\/albums\?rating=5&period=month$/);
		const filters = page.getByRole('group', { name: 'Album filters' });
		await expect(filters.getByText('5 stars', { exact: true })).toBeVisible();
		await expect(filters.getByText('This month', { exact: true })).toBeVisible();

		const history = page.getByRole('region', { name: 'Listening history' });
		const matching = history.getByRole('link', { name: /First Album/ });
		await expect(matching).toHaveCount(1);
		await expect(history.getByRole('link', { name: /Second Album|Third Album/ })).toHaveCount(0);
		await expect(matching).toHaveAttribute('href', /from=%2Falbums%3Frating%3D5%26period%3Dmonth/);

		await page.goBack();
		await expect(page.getByTitle('1 star, 0 albums')).toBeVisible();
		await expect(page.getByRole('link', { name: 'View 0 albums rated 1 star', exact: true })).toHaveCount(0);
		await page.goto('/albums?rating=1&period=month');
		await expect(page.getByText('No albums match these filters')).toBeVisible();
		await filters.getByRole('link', { name: 'Clear filters' }).click();
		await expect(page).toHaveURL(/\/albums$/);
		await expect(history.getByRole('link', { name: /Second Album/ }).last()).toBeVisible();
	});
}

test('import overwrites matching records and keeps other albums', async ({ page }) => {
	await mockLibrary(page, albums);
	await page.route('**/api/sync/*/push', (route) => route.fulfill({ json: [] }));
	await page.goto('/more');
	const sync = page.getByRole('region', { name: 'Library sync' });
	await expect(sync.getByRole('status')).toHaveText('Library is up to date');
	const chart = page.getByRole('figure');
	await expect(chart.getByTitle('5 stars, 1 album')).toBeVisible();

	await page.getByRole('button', { name: 'Import library' }).click();
	const chooserPromise = page.waitForEvent('filechooser');
	await page.getByRole('dialog').getByRole('button', { name: 'Choose file' }).click();
	const chooser = await chooserPromise;
	const importedArtist = { ...artist, id: crypto.randomUUID(), name: artist.name.toUpperCase() };
	await chooser.setFiles({
		name: 'library.json',
		mimeType: 'application/json',
		buffer: Buffer.from(
			JSON.stringify({
				application: 'better-music',
				format_version: 3,
				library: {
					artists: [importedArtist],
					albums: [
						{
							...albums[0],
							id: crypto.randomUUID(),
							artist_id: importedArtist.id,
							rating: 1,
							comment: 'Imported note',
						},
						{
							...albums[0],
							id: crypto.randomUUID(),
							artist_id: importedArtist.id,
							title: 'New album',
							rating: 1,
						},
					],
				},
			}),
		),
	});
	const review = page.getByRole('dialog', { name: 'Review import' });
	await expect(review.getByText('library.json', { exact: true })).toBeVisible();
	await expect(review.locator('dl > div').filter({ hasText: 'To add' }).locator('dd')).toHaveText('1');
	await expect(review.locator('dl > div').filter({ hasText: 'To overwrite' }).locator('dd')).toHaveText('2');
	await expect(review.getByText('10-point ratings will be converted')).toHaveCount(0);
	await expect(chart.getByTitle('5 stars, 1 album')).toBeVisible();
	const importToast = page.getByRole('status').filter({ hasText: 'Library imported' });
	await expect(importToast).toHaveCount(0);
	await review.getByRole('button', { name: 'Import and overwrite' }).click();
	await expect(importToast.locator('[data-toast-countdown]')).toBeVisible();
	await importToast.getByRole('button', { name: 'Dismiss notification' }).click();
	await expect(page.getByText(/Added: 1\. Overwritten: 2\./)).toBeVisible();
	await expect(chart.getByTitle('1 star, 2 albums')).toBeVisible();
	await expect(chart.getByTitle('5 stars, 0 albums')).toBeVisible();
	await expect(chart.getByTitle('4 stars, 1 album')).toBeVisible();
	await chart.getByTitle('1 star, 2 albums').click();
	await expect(page.getByRole('link', { name: /First Album/ })).toHaveAttribute('href', new RegExp(albums[0].id));
	await expect(page.getByRole('link', { name: /New album/ })).toBeVisible();
});

for (const version of [1, 2] as const) {
	test(`reviews legacy ratings from export format ${version} before applying changes`, async ({ page }) => {
		await mockLibrary(page, albums);
		await page.route('**/api/sync/*/push', (route) => route.fulfill({ json: [] }));
		await page.goto('/more');
		const chart = page.getByRole('figure');
		const review = page.getByRole('dialog', { name: 'Review import' });
		const artistId = version === 1 ? 1 : 'local:legacy-artist';
		const file = {
			name: 'legacy.json',
			mimeType: 'application/json',
			buffer: Buffer.from(
				JSON.stringify({
					application: 'better-music',
					format_version: version,
					library: {
						artists: [{ ...artist, id: artistId }],
						albums: [
							{ ...albums[0], id: 1, artist_id: artistId, rating: version === 1 ? 7 : 3 },
							{ ...albums[1], id: 2, artist_id: artistId, rating: 5 },
							{ ...albums[2], id: 3, artist_id: artistId, rating: null },
						],
					},
				}),
			),
		};

		async function chooseFile() {
			await page.getByRole('button', { name: 'Import library' }).click();
			const chooserPromise = page.waitForEvent('filechooser');
			await page.getByRole('button', { name: 'Choose file' }).click();
			await (await chooserPromise).setFiles(file);
		}

		await expect(chart.getByTitle('5 stars, 1 album')).toBeVisible();
		await chooseFile();
		await expect(review.getByText('10-point ratings will be converted')).toBeVisible();
		await review.getByRole('button', { name: 'Cancel' }).click();
		await expect(chart.getByTitle('5 stars, 1 album')).toBeVisible();

		await chooseFile();
		await expect(chart.getByTitle('5 stars, 1 album')).toBeVisible();
		await review.getByRole('button', { name: 'Import and overwrite' }).click();
		await expect(page.getByText(/Added: 0. Overwritten: 4/)).toBeVisible();
		await expect(chart.getByTitle('5 stars, 0 albums')).toBeVisible();
		await expect(chart.getByTitle(version === 1 ? '4 stars, 1 album' : '4 stars, 0 albums')).toBeVisible();
		await expect(chart.getByTitle('3 stars, 1 album')).toBeVisible();
		await expect(chart.getByTitle(version === 1 ? '2 stars, 1 album' : '2 stars, 2 albums')).toBeVisible();
	});
}

test('change email and password use borderless panels and fields', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 844 });
	await mockLibrary(page, albums);
	await page.route('**/api/account', (route) => route.fulfill({ json: { email: 'listener@example.com' } }));
	await page.goto('/more');

	for (const [trigger, title] of [
		['Change email address', 'Change email'],
		['Change password', 'Change password'],
	]) {
		await page.getByRole('button', { name: trigger, exact: true }).click();
		const dialog = page.getByRole('dialog', { name: title });
		await expect(dialog.getByRole('heading', { name: title }).locator('..')).toHaveCSS('border-top-width', '0px');
		const password = dialog.getByLabel('Current password', { exact: true });
		await password.focus();
		await expect(password.locator('..')).toHaveCSS('border-top-width', '0px');
		await password.fill('example-password');
		const toggle = password.locator('..').getByRole('button', { name: 'Show password' });
		await expect(toggle).toBeInViewport({ ratio: 1 });
		await expect(toggle.locator('svg')).toHaveCount(1);
		await expect(toggle).toHaveCSS('cursor', 'pointer');
		await toggle.press('Space');
		await expect(password).toHaveAttribute('type', 'text');
		const hide = password.locator('..').getByRole('button', { name: 'Hide password' });
		await expect(hide).toBeFocused();
		await expect(hide).toHaveCSS('outline-width', '2px');
		await hide.click();
		await expect(password).toHaveAttribute('type', 'password');
		await expect(password).toHaveValue('example-password');
		if (title === 'Change email') {
			const email = dialog.getByRole('textbox', { name: 'New email' });
			await expect(email).toHaveValue('listener@example.com');
			await email.focus();
			await expect(email).toHaveCSS('border-top-width', '0px');
		}
		await dialog.getByRole('button', { name: 'Cancel' }).click();
		await expect(dialog).toBeHidden();
	}
});
