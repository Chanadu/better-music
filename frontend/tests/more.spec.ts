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
		const month = library.getByRole('button', { name: 'This month', exact: true });
		await expect.poll(async () => (await bounds(closePeriod)).x - (await bounds(month)).x).toBeGreaterThan(0);
		await closePeriod.tap();

		const sync = support.getByRole('region', { name: 'Library sync' });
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

test('keeps import validation and JSON export available from the settings rows', async ({ page }) => {
	await mockLibrary(page, albums);
	await page.goto('/more');

	await expect(page.getByRole('figure').getByTitle('5 stars, 1 album')).toBeVisible();

	await page.getByRole('button', { name: 'Import library' }).click();
	const warning = page.getByRole('dialog', { name: 'Overwrite matching library records?' });
	await expect(warning.getByText(/ratings, notes, and listening dates/)).toBeVisible();
	await warning.getByRole('button', { name: 'Cancel' }).click();
	await expect(warning).toBeHidden();
	await page.getByRole('button', { name: 'Import library' }).click();
	const chooserPromise = page.waitForEvent('filechooser');
	await warning.getByRole('button', { name: 'Choose file' }).click();
	const chooser = await chooserPromise;
	await chooser.setFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{') });
	await expect(page.getByRole('alert').filter({ hasText: /JSON/i })).toBeVisible();

	const downloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export library' }).click();
	const download = await downloadPromise;
	expect(download.suggestedFilename()).toMatch(/^better-music-library-\d{4}-\d{2}-\d{2}\.json$/);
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
		const bar = page.getByRole('link', { name: '5 stars, 1 album', exact: true });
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
		const zeroBar = page.getByRole('link', { name: '1 star, 0 albums', exact: true });
		await expect(zeroBar).toHaveAttribute('href', '/albums?rating=1&period=month');
		await zeroBar.click();
		await expect(page.getByText('No albums match these filters')).toBeVisible();
		await filters.getByRole('link', { name: 'Clear filters' }).click();
		await expect(page).toHaveURL(/\/albums$/);
		await expect(history.getByRole('link', { name: /Second Album/ }).last()).toBeVisible();
	});
}

test('import overwrites matching records and keeps other albums', async ({ page }) => {
	await mockLibrary(page, albums);
	await page.goto('/more');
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
				format_version: 2,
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
	await expect(page.getByText(/Added: 1\. Overwritten: 2\./)).toBeVisible();
	await expect(chart.getByTitle('1 star, 2 albums')).toBeVisible();
	await expect(chart.getByTitle('5 stars, 0 albums')).toBeVisible();
	await expect(chart.getByTitle('4 stars, 1 album')).toBeVisible();
	await chart.getByTitle('1 star, 2 albums').click();
	await expect(page.getByRole('link', { name: /First Album/ })).toHaveAttribute('href', new RegExp(albums[0].id));
	await expect(page.getByRole('link', { name: /New album/ })).toBeVisible();
});
