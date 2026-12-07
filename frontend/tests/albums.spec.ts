import { expect, test } from '@playwright/test';
import { albums, bounds, mockLibrary, openAlbums } from './support/library';

test('mobile sorting uses the header and desktop sorting uses the column headers', async ({ page }) => {
	await openAlbums(page);
	const history = page.getByRole('region', { name: 'Listening history' });
	const rows = history.getByRole('link');
	const sort = page.getByRole('button', { name: 'Sort albums', exact: true });
	await expect(sort).toHaveCount(0);

	await page.setViewportSize({ width: 390, height: 1000 });
	const search = page.getByRole('button', { name: 'Show album search' });
	const closedSearch = await bounds(search);
	const closedSort = await bounds(sort);
	await sort.click();
	const group = page.getByRole('group', { name: 'Album sorting' });
	await expect.poll(async () => (await bounds(group)).width).toBeGreaterThan(250);
	const openSort = page.getByRole('button', { name: 'Close album sorting' });
	await expect.poll(async () => (await bounds(openSort)).x).toBeLessThan(closedSort.x - 200);
	const tray = group.locator('..');
	expect((await bounds(tray)).x + (await bounds(tray)).width).toBeCloseTo(closedSort.x + closedSort.width);
	await expect.poll(async () => (await bounds(search)).x).toBeLessThan(closedSearch.x - 100);
	await expect
		.poll(async () => {
			const icon = await bounds(search);
			return icon.x + icon.width - (await bounds(group.locator('..'))).x;
		})
		.toBeLessThanOrEqual(1);
	await expect(group.locator('..')).toHaveCSS('transition-duration', '0.2s');
	const rating = group.getByRole('button', { name: /^Sort by Rating/ });
	await rating.click();
	await expect(rows.first()).toContainText('First Album');
	await rating.click();
	await expect(rows.first()).toContainText('Fourth Album');
	await rating.press('Escape');
	await expect(group.locator('..')).toHaveAttribute('inert');
	await expect(group.locator('..')).toHaveCSS('opacity', '0');
	await expect(sort).toBeFocused();
	await expect.poll(async () => (await bounds(sort)).x).toBeCloseTo(closedSort.x);

	await sort.click();
	await search.click();
	await expect(page.getByPlaceholder('Search albums').filter({ visible: true })).toBeFocused();
	await expect(group.locator('..')).toHaveAttribute('inert');

	await page.setViewportSize({ width: 1280, height: 1000 });
	await expect(sort).toHaveCount(0);
	await history.getByRole('button', { name: /^Sort by Rating/ }).click();
	await expect(rows.first()).toContainText('First Album');
});

test('opening a history row shows its details and returning preserves the sort', async ({ page }) => {
	await openAlbums(
		page,
		albums.map((album, index) => (index === 3 ? { ...album, comment: 'My notes for this listen.' } : album)),
	);
	const history = page.getByRole('region', { name: 'Listening history' });
	const rating = history.getByRole('button', { name: /^Sort by Rating/ });
	await rating.click();
	await rating.click();
	const firstRow = history.getByRole('link').first();
	await expect(firstRow).toContainText('Fourth Album');
	await firstRow.click();

	await expect(page.getByRole('heading', { name: 'Fourth Album' })).toBeVisible();
	await expect(page.getByText('My notes for this listen.')).toBeVisible();
	await page.getByRole('link', { name: 'Go back' }).click();
	await expect(page).toHaveURL(/\/albums$/);
	await expect(firstRow).toContainText('Fourth Album');
});

test('a queue-only library shows the empty Albums state', async ({ page }) => {
	await mockLibrary(page, [{ ...albums[0], listened: false, listened_at: null, rating: null }]);
	await page.goto('/albums');

	await expect(page.getByRole('heading', { name: 'No listened albums yet' })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Albums podium' })).toHaveCount(0);
	await expect(page.getByRole('region', { name: 'Listening history' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: /First Album/ })).toHaveCount(0);
});
