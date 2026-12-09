import { expect, test } from '@playwright/test';
import type { Artist } from '../src/lib/scripts/generated/api';
import { albums, artist, bounds, mockLibrary } from './support/library';

test('artist detail shows desktop actions and a sliding mobile tray', async ({ page }) => {
	const queued = { ...albums[1], year: 2020, listened: false, rating: null, listened_at: null };
	await mockLibrary(page, [{ ...albums[0], year: 2024 }, { ...albums[2], rating: 4 }, queued]);
	await page.goto(`/artist?id=${artist.id}`);

	const edit = page.getByRole('button', { name: 'Edit artist' });
	const remove = page.getByRole('button', { name: 'Delete artist' });
	const toggle = page.getByRole('button', { name: 'Artist actions', exact: true });
	await expect(edit).toBeVisible();
	await expect(remove).toBeVisible();
	await expect(toggle).toHaveCount(0);
	await edit.click();
	await expect(page.getByRole('dialog', { name: 'Edit artist' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(edit).toBeFocused();

	const stats = page.getByLabel('Artist stats');
	const rating = page.getByRole('group', { name: 'Average rating' });
	await expect(rating.getByText('4.5 out of 5 stars')).toBeAttached();
	await expect(rating.locator('span[style*="width: 50%"]')).toBeVisible();
	await expect(stats.locator('dt')).toHaveText(['Albums', 'Listened', 'In queue', 'Added']);
	await expect(stats.locator('dd').nth(0)).toHaveText('3');
	await expect(stats.locator('dd').nth(1)).toHaveText('2');
	await expect(stats.locator('dd').nth(2)).toHaveText('1');
	await page.setViewportSize({ width: 320, height: 844 });
	await expect(rating.locator('span[style*="width: 50%"]')).toBeVisible();
	await expect(edit).toHaveCount(0);
	await toggle.click();
	await expect(edit).toBeFocused();
	await expect(remove).toBeVisible();
	await edit.press('Escape');
	await expect(toggle).toBeFocused();
	await expect(remove).toHaveCount(0);

	const discography = page.getByRole('region', { name: 'Discography' });
	const queuedRow = discography.getByRole('link', { name: 'View Second Album' });
	await expect(queuedRow).toBeVisible();
	const addAlbum = page.getByRole('button', { name: 'Add album' });
	await expect(addAlbum).toBeInViewport();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

	await page.setViewportSize({ width: 320, height: 620 });
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	const lastRow = await bounds(discography.getByRole('link').last());
	const gap = (await bounds(addAlbum)).y - (lastRow.y + lastRow.height);
	expect(gap).toBeGreaterThanOrEqual(0);
	expect(gap).toBeLessThanOrEqual(12);

	await queuedRow.click();
	await expect(page.getByRole('heading', { name: queued.title })).toBeVisible();
	await page.getByRole('link', { name: 'Go back · Artist' }).click();
	await expect(page.getByRole('heading', { name: artist.name })).toBeVisible();
});

test('discography shares saved column sorting across desktop and the mobile sort tray', async ({ page }) => {
	const queued = {
		...albums[1],
		year: 2026,
		listened: false,
		rating: null,
		listened_at: null,
		created_at: '2026-02-01T00:00:00Z',
	};
	const rated = { ...albums[0], year: 2024 };
	const lowerRated = { ...albums[2], year: 2022 };
	await mockLibrary(page, [rated, queued, lowerRated]);
	await page.goto(`/artist?id=${artist.id}`);

	const discography = page.getByRole('region', { name: 'Discography' });
	const sort = discography.getByRole('group', { name: 'Discography sorting' });
	const byRating = sort.getByRole('button', { name: /^Sort by Rating/ });
	const rows = discography.getByRole('link', { name: /^View / });
	await expect(sort.getByRole('button', { name: /^Sort by Release year/ })).toHaveAttribute('aria-pressed', 'true');
	await expect(rows.first()).toHaveAccessibleName(/Second Album/);
	await expect(discography.getByRole('radio')).toHaveCount(0);
	await sort.getByRole('button', { name: /^Sort by Date added/ }).click();
	await expect(rows.first().locator('time:visible')).toHaveAttribute('datetime', queued.created_at);
	await byRating.click();
	await expect(rows.first()).toHaveAccessibleName(/First Album/);
	await expect(rows.last()).toHaveAccessibleName(/Second Album/);
	await page.reload();
	await expect(byRating).toHaveAttribute('aria-pressed', 'true');
	await expect(rows.first()).toHaveAccessibleName(/First Album/);

	const search = discography.getByRole('searchbox', { name: 'Search discography' });
	await search.fill('Second');
	await expect(rows).toHaveCount(1);
	await expect(rows.first()).toHaveAccessibleName(/Second Album/);
	await search.clear();

	await page.setViewportSize({ width: 320, height: 844 });
	const toggle = discography.getByRole('button', { name: 'Sort discography', exact: true });
	await expect(sort).toBeHidden();
	await toggle.click();
	await expect(byRating).toBeVisible();
	await expect(byRating).toHaveAttribute('aria-pressed', 'true');
	await byRating.click();
	await expect(rows.first()).toHaveAccessibleName(/Third Album/);
	await expect(rows.last()).toHaveAccessibleName(/Second Album/);
	await page.keyboard.press('Escape');
	await expect(toggle).toBeFocused();
	await expect(sort).toBeHidden();
});

test('Artists uses a mobile sort tray and sortable desktop columns', async ({ page }) => {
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
	await sortToggle.click();
	await expect(sort.locator('../..')).toHaveCSS('transition-property', 'width');
	await expect(searchToggle).toBeVisible();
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

test('Spotify search applies an artist to the form and preserves the draft when going back', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await mockLibrary(page, albums);
	await page.route('**/api/spotify/search/artists?*', (route) =>
		route.fulfill({ json: [{ id: 'spotify-cedar', name: 'Cedar Hollow', images: [] }] }),
	);
	await page.route('**/api/sync/artists/push', (route) => route.fulfill({ json: [] }));
	await page.goto('/artists');

	const trigger = page.getByRole('button', { name: 'Create artist' });
	await trigger.click();
	const add = page.getByRole('dialog', { name: 'Add artist' });
	await add.getByRole('textbox', { name: 'Artist name' }).fill('First draft');
	await add.getByRole('button', { name: 'Search Spotify' }).click();
	const spotify = page.getByRole('dialog', { name: 'Search Spotify' });
	await spotify.getByRole('button', { name: 'Back' }).click();
	await expect(add.getByRole('textbox', { name: 'Artist name' })).toHaveValue('First draft');

	await add.getByRole('button', { name: 'Search Spotify' }).click();
	await spotify.getByRole('searchbox').fill('Cedar');
	const result = spotify.getByRole('radio', { name: 'Cedar Hollow' });
	await result.press('Space');
	await expect(result).toBeChecked();
	await spotify.getByRole('button', { name: 'Use this artist' }).click();
	await expect(add.getByRole('textbox', { name: 'Artist name' })).toHaveValue('Cedar Hollow');
	await expect(page.getByRole('link', { name: /Cedar Hollow/ })).toHaveCount(0);
	await add.getByRole('button', { name: 'Add artist' }).click();
	await expect(add).toBeHidden();
	await expect(page.getByRole('link', { name: /Cedar Hollow/ })).toBeVisible();
	await expect(trigger).toBeFocused();
});

test('Edit artist shows the linked Spotify photo beside the name', async ({ page }) => {
	const cover = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
	await mockLibrary(page, albums, [{ ...artist, spotify_id: 'spotify-id', cover_url: cover }]);
	await page.goto(`/artist?id=${artist.id}`);
	await page.getByRole('button', { name: 'Edit artist' }).click();
	const dialog = page.getByRole('dialog', { name: 'Edit artist' });
	await expect(dialog.getByRole('img', { name: `${artist.name} Spotify artist photo` })).toHaveAttribute(
		'src',
		cover,
	);
	await expect(dialog.getByRole('textbox', { name: 'Artist name' })).toHaveValue(artist.name);
});
