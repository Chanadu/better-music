import { expect, test } from '@playwright/test';
import { albums, bounds, mockLibrary, openAlbums } from './support/library';

test('Albums renders a window of history rows on desktop and mobile', async ({ page }) => {
	const library = Array.from({ length: 350 }, (_, index) => ({
		...albums[0],
		id: `00000000-0000-4000-8000-${(index + 1000).toString().padStart(12, '0')}`,
		title: `Album ${index.toString().padStart(3, '0')}${index % 3 === 0 ? ' with a title long enough to wrap' : ''}`,
	}));
	await mockLibrary(page, library);
	await page.goto('/albums');

	const history = page.getByRole('region', { name: 'Listening history' });
	const rows = history.getByRole('link');
	const first = history.getByRole('link', { name: /^Album 000/ });
	const last = history.getByRole('link', { name: /^Album 349/ });
	await history.getByRole('button', { name: /^Sort by Album/ }).click();
	await expect(first).toBeInViewport();
	await expect(first.locator('..')).toHaveAttribute('aria-setsize', '350');
	expect(await rows.count()).toBeLessThan(35);

	await first.focus();
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await expect(last).toBeInViewport();
	await expect(first).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(history.getByRole('link', { name: /^Album 001/ })).toBeFocused();

	await page.setViewportSize({ width: 320, height: 844 });
	const pager = page.locator('[data-library-scroll][aria-label="Albums"]');
	await pager.evaluate((element) => (element.scrollTop = element.scrollHeight));
	await expect(last).toBeInViewport();
	await expect(first).toHaveCount(0);
	expect(await rows.count()).toBeLessThan(35);

	await page.getByRole('button', { name: 'Show album search' }).click();
	await page.getByRole('searchbox', { name: 'Search albums' }).fill('Album 217');
	await expect(rows.first()).toContainText('Album 217');
	await expect(last).toHaveCount(0);
});

test('mobile sorting uses the header and desktop sorting uses the column headers', async ({ page }) => {
	await openAlbums(page);
	const history = page.getByRole('region', { name: 'Listening history' });
	const rows = history.getByRole('link');
	const sort = page.getByRole('button', { name: 'Sort albums', exact: true });
	await expect(sort).toHaveCount(0);

	await page.setViewportSize({ width: 390, height: 1000 });
	const search = page.getByRole('button', { name: 'Show album search' });
	await expect(search).toBeVisible();
	const closedSearch = await bounds(search);
	const closedSort = await bounds(sort);
	await sort.click();
	const group = page
		.locator('[data-library-controls]')
		.getByRole('group', { name: 'Album sorting', includeHidden: true });
	await expect.poll(async () => (await bounds(group)).width).toBeGreaterThan(250);
	const openSort = page.getByRole('button', { name: 'Close album sorting' });
	await expect.poll(async () => (await bounds(openSort)).x).toBeLessThan(closedSort.x - 200);
	const tray = group.locator('..');
	await expect
		.poll(async () => {
			const box = await bounds(tray);
			return box.x + box.width;
		})
		.toBeCloseTo(closedSort.x + closedSort.width);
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

test('album actions slide open on mobile and are always visible on desktop', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const [album] = albums;
	await mockLibrary(page, [album]);
	await page.goto(`/album?id=${album.id}&artist_id=${album.artist_id}`);

	const toggle = page.getByRole('button', { name: 'Album actions', exact: true });
	const close = page.getByRole('button', { name: 'Close album actions' });
	const tray = page.getByRole('button', { name: /^(Close )?album actions$/i }).locator('..');
	const edit = page.getByRole('button', { name: 'Edit album', exact: true });
	const remove = page.getByRole('button', { name: 'Delete album', exact: true });
	await expect(edit).toHaveCount(0);
	await expect(tray).toHaveCSS('transition-property', 'width');
	await expect(tray).toHaveCSS('width', '44px');
	await toggle.click();
	await expect(close).toHaveAttribute('aria-expanded', 'true');
	await expect(tray).toHaveCSS('width', '132px');
	await expect(edit).toBeFocused();
	await edit.press('Escape');
	await expect(toggle).toBeFocused();
	await expect(edit).toHaveCount(0);

	await toggle.click();
	await edit.click();
	await expect(page.getByRole('dialog').getByRole('heading', { name: 'Edit Album' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await close.click();

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(tray).toHaveCSS('transition-property', 'none');
	await page.emulateMedia({ reducedMotion: 'no-preference' });

	await page.setViewportSize({ width: 1280, height: 1000 });
	await expect(tray).toHaveCount(0);
	await expect(edit).toBeVisible();
	await expect(remove).toBeVisible();
	await remove.click();
	await expect(page.getByRole('dialog').getByRole('heading', { name: /^Delete album/ })).toBeVisible();
});
