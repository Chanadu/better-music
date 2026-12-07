import { expect, test } from '@playwright/test';
import type { Artist } from '../src/lib/scripts/generated/api';
import { albums, artist, bounds, mockLibrary } from './support/library';

test('discography sorting stays native with a saved custom dropdown preference', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem('bettermusic:settings', JSON.stringify({ useNativeDropdowns: false }));
	});
	await mockLibrary(page, albums);
	await page.goto(`/artist?id=${artist.id}`);

	const sort = page.getByRole('combobox', { name: 'discography-sort' });
	await expect(sort).toHaveValue('year');
	await sort.selectOption('rating');
	await page.reload();
	await expect(sort).toHaveValue('rating');
});

test('Artists uses the animated mobile controls and sortable desktop columns', async ({ page }) => {
	const otherArtist: Artist = {
		...artist,
		id: '00000000-0000-4000-8000-000000000003',
		name: 'Aster Vale',
		created_at: '2026-04-01T00:00:00Z',
	};
	await mockLibrary(page, albums, [artist, otherArtist]);
	await page.goto('/artists');

	const rows = page.locator('a[href^="/artist?id="]');
	const sort = page.getByRole('group', { name: 'Artist sorting' });
	const artistSort = sort.getByRole('button', { name: /^Sort by Artist/ });
	await expect(rows.first()).toHaveAccessibleName(/Test Artist.*Average rating.*3\.5 out of 5/);
	await expect(rows.first().locator('span[style*="width: 50%"]')).toHaveCount(1);
	await artistSort.click();
	await expect(rows.first()).toContainText(otherArtist.name);
	await artistSort.click();
	await expect(rows.first()).toContainText(artist.name);
	await sort.getByRole('button', { name: /^Sort by Added/ }).click();
	await expect(rows.first()).toContainText(otherArtist.name);

	await page.setViewportSize({ width: 390, height: 1000 });
	const sortToggle = page.getByRole('button', { name: 'Sort artists', exact: true });
	const searchToggle = page.getByRole('button', { name: 'Show artist search' });
	await expect(searchToggle).toBeVisible();
	const closedSearch = await bounds(searchToggle);
	await sortToggle.click();
	await expect(sort.locator('..')).toHaveCSS('transition-duration', '0.2s');
	await expect.poll(async () => (await bounds(searchToggle)).x).toBeLessThan(closedSearch.x - 100);
	const ratingSort = sort.getByRole('button', { name: /^Sort by Rating/ });
	await ratingSort.click();
	await expect(rows.first()).toContainText(artist.name);
	await ratingSort.press('Escape');
	await expect(sortToggle).toBeFocused();

	await searchToggle.click();
	const search = page.getByRole('searchbox', { name: 'Search artists' });
	await expect(search).toBeFocused();
	await search.fill('Aster');
	await expect(rows).toHaveCount(1);
	await expect(rows.first()).toContainText(otherArtist.name);
	await search.press('Escape');
	await expect(searchToggle).toBeFocused();
	await expect(rows).toHaveCount(2);
});

test('Artists renders a window of rows while searching and sorting the whole library', async ({ page }) => {
	const library = Array.from({ length: 350 }, (_, index) => ({
		...artist,
		id: `00000000-0000-4000-8000-${(index + 1000).toString().padStart(12, '0')}`,
		name: `Artist ${index.toString().padStart(3, '0')}${index % 3 === 0 ? ' with a name long enough to wrap on a phone' : ''}`,
	}));
	await mockLibrary(page, [], library);
	await page.goto('/artists');

	const rows = page.locator('a[href^="/artist?id="]');
	const first = page.getByRole('link', { name: /^Artist 000/ });
	const last = page.getByRole('link', { name: /^Artist 349/ });
	await expect(first).toBeInViewport();
	await expect(first.locator('..')).toHaveAttribute('aria-setsize', '350');
	expect(await rows.count()).toBeLessThan(35);
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await expect(last).toBeInViewport();
	await expect(first).toHaveCount(0);
	expect(await rows.count()).toBeLessThan(35);

	await page.evaluate(() => window.scrollTo(0, 0));
	const sortByArtist = page.getByRole('button', { name: /^Sort by Artist/ });
	await sortByArtist.click();
	await expect(first).toBeInViewport();
	await sortByArtist.click();
	await expect(last).toBeInViewport();
	await expect(last.locator('..')).toHaveAttribute('aria-posinset', '1');

	// Make the measured mobile row heights differ from the virtualizer's estimate.
	await page.addStyleTag({
		content: '[data-library-scroll][aria-label="Artists"] li[data-index] { min-height: 120px; }',
	});
	await page.setViewportSize({ width: 320, height: 844 });
	const pager = page.locator('[data-library-scroll][aria-label="Artists"]');
	await expect(pager.getByRole('link', { name: /^Artist 349/ })).toBeInViewport();
	// Measuring newly rendered rows can move the bottom of the virtual list.
	await expect(async () => {
		await pager.evaluate((element) => (element.scrollTop = element.scrollHeight));
		await expect(first).toBeInViewport({ timeout: 250 });
	}).toPass({ timeout: 5000 });
	await expect(last).toHaveCount(0);
	expect(await rows.count()).toBeLessThan(35);
	await expect
		.poll(async () => {
			const firstBox = await bounds(first.locator('..'));
			const previousBox = await bounds(first.locator('xpath=../preceding-sibling::li[1]'));
			return Math.abs(firstBox.y - previousBox.y - previousBox.height);
		})
		.toBeLessThan(1);

	await first.click();
	await expect(page.getByRole('heading', { name: library[0].name })).toBeVisible();
	await page.goBack();
	await expect(first).toBeInViewport();

	await pager.evaluate((element) => (element.scrollTop = 0));
	await page.getByRole('button', { name: 'Show artist search' }).click();
	const search = page.getByRole('searchbox', { name: 'Search artists' });
	await search.fill('Artist 217');
	await expect(rows.first()).toContainText('Artist 217');
	await search.press('Escape');
	await expect(last).toBeInViewport();
});
