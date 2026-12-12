import { expect, test } from '@playwright/test';
import { albums, artist, bounds, mockLibrary, openAlbums } from './support/library';

test('album detail shows loading, inline storage retry, and a missing album', async ({ page }) => {
	await mockLibrary(page, []);
	await page.addInitScript(() => {
		const open = indexedDB.open.bind(indexedDB);
		Object.defineProperty(indexedDB, 'open', {
			configurable: true,
			value(name: string, version?: number) {
				if (!sessionStorage.getItem('test-storage-ready')) throw new Error('Test storage failure');
				return open(name, version);
			},
		});
	});
	await page.goto(`/album?id=${albums[0].id}&artist_id=${artist.id}`);

	await expect(page.getByRole('status').filter({ hasText: 'Loading album' })).toBeVisible();
	const alert = page.getByRole('alert').filter({ hasText: 'Unable to save on this device' });
	await expect(alert).toContainText('Test storage failure');
	const retry = alert.getByRole('button', { name: 'Try again' });
	await retry.evaluate((button) => {
		// Record the busy state even if the simulated retry rejects before the next render frame.
		const observer = new MutationObserver((records) => {
			if (records.some((record) => record.oldValue !== null)) {
				button.setAttribute('data-test-retry-finished', 'true');
				observer.disconnect();
			}
		});
		observer.observe(button, { attributeFilter: ['disabled'], attributeOldValue: true });
	});
	await retry.press('Enter');
	await expect(retry).toHaveAttribute('data-test-retry-finished', 'true');
	await expect(retry).toBeEnabled();
	await expect(alert).toContainText('Test storage failure');

	// Dexie caches failed opens for the lifetime of the document.
	await page.evaluate(() => sessionStorage.setItem('test-storage-ready', 'yes'));
	await page.reload();
	await expect(alert).toBeHidden();
	await expect(page.getByText('Album not found.')).toBeVisible();
	await page.getByRole('link', { name: 'Back to albums' }).click();
	await expect(page).toHaveURL(/\/albums$/);
});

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
	await sort.click();
	const group = page.getByRole('group', { name: 'Album sorting' });
	await expect(group.locator('../..')).toHaveCSS('transition-property', 'width');
	const close = page.getByRole('button', { name: 'Close album sorting' });
	await expect.poll(async () => (await bounds(close)).x).toBeGreaterThan((await bounds(group)).x);
	await expect(search).toBeVisible();
	const rating = group.getByRole('button', { name: /^Sort by Rating/ });
	await rating.click();
	await expect(rows.first()).toContainText('First Album');
	await expect(rating).toHaveAttribute('aria-pressed', 'true');
	await rating.click();
	await expect(rows.first()).toContainText('Fourth Album');
	await page.keyboard.press('Escape');
	await expect(group).toHaveCount(0);
	await expect(sort).toBeFocused();

	await sort.click();
	await search.click();
	await expect(page.getByPlaceholder('Search albums').filter({ visible: true })).toBeFocused();
	await expect(group).toHaveCount(0);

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

test('empty Albums and Listen each offer an add action at tablet width', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 900 });
	await mockLibrary(page, [], []);
	await page.goto('/albums');
	const nav = page.getByRole('navigation', { name: 'Library' });
	const dialog = page.getByRole('dialog', { name: 'Add album' });

	for (const [tab, heading] of [
		['Albums', 'No listened albums yet'],
		['Listen', 'Nothing in your queue'],
	]) {
		await nav.getByRole('link', { name: tab, exact: true }).click();
		const panel = page.getByRole('region', { name: tab, exact: true });
		await expect(panel.getByRole('heading', { name: heading })).toBeInViewport();
		const add = panel.getByRole('button', { name: 'Add album', exact: true });
		await expect(add).toHaveCount(1);
		await expect(add).toBeInViewport();
		await add.click();
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: 'Close' }).click();
	}
});

test('desktop album actions open directly and restore focus', async ({ page }) => {
	const [album] = albums;
	await mockLibrary(page, [album]);
	await page.goto(`/album?id=${album.id}&artist_id=${album.artist_id}`);

	const edit = page.getByRole('button', { name: 'Edit album', exact: true });
	const remove = page.getByRole('button', { name: 'Delete album', exact: true });
	await expect(edit).toBeVisible();
	await expect(remove).toBeVisible();
	await expect(page.getByRole('button', { name: 'Album actions' })).toHaveCount(0);
	await edit.click();
	await expect(page.getByRole('dialog', { name: 'Edit album' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(edit).toBeFocused();

	await remove.click();
	const confirmation = page.getByRole('dialog', { name: 'Delete album?' });
	await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await confirmation.getByRole('button', { name: 'Cancel' }).click();
	await expect(remove).toBeFocused();
});

test('moving a listened album to the queue explains the loss and Undo restores the listen', async ({ page }) => {
	const album = { ...albums[0], listened_at: '2026-01-01', comment: 'Keep this note.' };
	await mockLibrary(page, [album]);
	await page.route('**/api/sync/albums/push', (route) => route.fulfill({ json: [] }));
	await page.goto(`/album?id=${album.id}&artist_id=${album.artist_id}`);

	const edit = page.getByRole('button', { name: 'Edit album', exact: true });
	const form = page.getByRole('dialog', { name: 'Edit album' });
	await edit.click();
	await form.getByRole('button', { name: 'Move back to queue…', exact: true }).click();
	await expect(form.getByRole('status')).toContainText('clears the rating and listening date');
	await form.getByRole('button', { name: 'Keep in history' }).click();
	await expect(form.getByRole('radio', { name: '5 stars' })).toBeChecked();

	await form.getByRole('button', { name: 'Move back to queue…', exact: true }).click();
	await form.getByRole('button', { name: 'Move back to queue', exact: true }).click();
	const moved = page.getByRole('dialog', { name: 'Moved back to queue' });
	await expect(moved).toBeVisible();
	await expect(page.getByText('Keep this note.', { exact: true })).toBeVisible();
	await moved.getByRole('button', { name: 'Undo move' }).click();
	await expect(moved).toBeHidden();
	await edit.click();
	await expect(form.getByRole('radio', { name: '5 stars' })).toBeChecked();
	await expect(form.locator('input[name="listenedAt"]')).toHaveValue('2026-01-01');
});

test.describe('calendar dates in Chicago', () => {
	test.use({ timezoneId: 'America/Chicago', locale: 'en-US' });

	test('a legacy timestamp has the same date in history, detail, and edit', async ({ page }) => {
		const [album] = albums;
		await mockLibrary(page, [album]);
		await page.goto('/albums');
		const row = page.getByRole('region', { name: 'Listening history' }).getByRole('link', { name: /First Album/ });
		await expect(row).toContainText('Dec 31, 2025');
		await row.click();
		await expect(page.getByText('Dec 31, 2025', { exact: true }).last()).toBeVisible();
		await page.getByRole('button', { name: 'Edit album', exact: true }).click();
		await expect(page.getByRole('dialog').locator('input[name="listenedAt"]')).toHaveValue('2025-12-31');
	});
});

test.describe('on a touchscreen', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });

	test('failed album sync links to Library data and scrolls it into view', async ({ page }) => {
		const [album] = albums;
		await mockLibrary(page, [album]);
		await page.route('**/api/sync/albums/push', (route) => route.fulfill({ status: 503, json: {} }));
		await page.goto(`/album?id=${album.id}&artist_id=${album.artist_id}`);
		await page.getByRole('button', { name: 'Album actions' }).tap();
		await page.getByRole('button', { name: 'Edit album', exact: true }).tap();
		const dialog = page.getByRole('dialog', { name: 'Edit album' });
		await dialog.getByRole('textbox', { name: 'Album title' }).fill('Saved locally');
		await dialog.getByRole('button', { name: 'Save changes' }).tap();

		await page.getByRole('link', { name: 'Sync failed. Review Library data in More.' }).tap();
		await expect(page).toHaveURL(/\/more#more-library-data$/);
		await expect(page.getByRole('heading', { name: 'Library data', exact: true })).toBeInViewport();
	});

	test('opens and saves album edits by touch with the artist fixed', async ({ page }) => {
		const [album] = albums;
		await mockLibrary(page, [album]);
		await page.route('**/api/sync/albums/push', (route) => route.fulfill({ json: [] }));
		await page.goto(`/album?id=${album.id}&artist_id=${album.artist_id}`);

		await page.getByRole('button', { name: 'Album actions' }).tap();
		const edit = page.getByRole('button', { name: 'Edit album', exact: true });
		await edit.tap();
		const dialog = page.getByRole('dialog', { name: 'Edit album' });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole('combobox')).toHaveCount(0);
		await expect(dialog.getByRole('textbox', { name: 'Artist', exact: true })).toHaveCount(0);
		await expect(dialog.locator('dd')).toHaveText('Test Artist');
		await dialog.getByRole('textbox', { name: 'Album title' }).fill('Updated by touch');
		await dialog.getByRole('button', { name: 'Save changes' }).tap();
		await expect(dialog).toBeHidden();
		await expect(page.getByRole('heading', { name: 'Updated by touch' })).toBeVisible();
	});

	test('slides open just Edit and Delete and restores focus after cancellation', async ({ page }) => {
		const [album] = albums;
		await mockLibrary(page, [album]);
		await page.goto(`/album?id=${album.id}&artist_id=${album.artist_id}`);
		const trigger = page.getByRole('button', { name: 'Album actions' });
		const edit = page.getByRole('button', { name: 'Edit album', exact: true });
		const remove = page.getByRole('button', { name: 'Delete album', exact: true });
		await expect(edit).toHaveCount(0);
		await trigger.tap();
		const collapse = page.getByRole('button', { name: 'Close album actions' });
		const tray = collapse.locator('..');
		await expect(tray).toHaveCSS('transition-property', 'width');
		await expect(tray).toHaveCSS('width', '132px');
		await expect(tray.getByRole('button')).toHaveCount(3);
		await expect(edit).toBeFocused();
		await edit.press('Escape');
		await expect(trigger).toBeFocused();

		await trigger.tap();
		await remove.tap();
		const confirmation = page.getByRole('dialog', { name: 'Delete album?' });
		await expect(confirmation).toBeVisible();
		await confirmation.getByRole('button', { name: 'Cancel' }).tap();
		await expect(remove).toBeFocused();
	});
});

for (const width of [320, 1280]) {
	test(`release-year validation preserves the form layout at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 840 });
		await mockLibrary(page, albums);
		await page.goto('/albums');
		await page.getByRole('button', { name: width < 640 ? 'Create album' : 'Add album' }).click();
		const dialog = page.getByRole('dialog', { name: 'Add album' });
		const title = dialog.getByRole('textbox', { name: 'Album title' });
		const year = dialog.getByRole('textbox', { name: 'Release year' });
		const notes = dialog.getByRole('textbox', { name: 'Notes (optional)' });
		const before = await Promise.all([title.boundingBox(), year.boundingBox(), notes.boundingBox()]);
		await year.fill('34');
		await expect(year).toHaveAttribute('aria-invalid', 'true');
		await expect(year).toHaveAccessibleDescription(/1000/);
		expect(await Promise.all([title.boundingBox(), year.boundingBox(), notes.boundingBox()])).toEqual(before);
		await year.fill('2004');
		await expect(year).toHaveAttribute('aria-invalid', 'false');
	});
}

test('mobile Spotify search scrolls 15 results and rejects an album already in the library', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 760 });
	await mockLibrary(page, [{ ...albums[0], spotify_id: 'spotify-14' }, ...albums.slice(1)]);
	const queries: (string | null)[] = [];
	const names = Array.from({ length: 15 }, (_, index) => `Spotify album ${index + 1}`);
	await page.route('**/api/spotify/search/albums?*', (route) => {
		const params = new URL(route.request().url()).searchParams;
		queries.push(params.get('q'));
		if (queries.length === 1) return route.fulfill({ status: 503, json: { detail: 'Unavailable' } });
		if (params.get('q') === 'No results') return route.fulfill({ json: [] });
		const count = Number(params.get('limit'));
		return route.fulfill({
			json: names.slice(0, count).map((name, index) => ({
				id: `spotify-${index}`,
				name,
				release_date: '2004',
				images: [],
				artists: [{ id: 'spotify-artist', name: 'Spotify Artist' }],
			})),
		});
	});
	await page.goto('/albums');
	const history = page.getByRole('region', { name: 'Listening history' });
	await expect(history.getByRole('link', { name: /First Album/ })).toBeVisible();
	await page.getByRole('button', { name: 'Create album' }).click();
	await page.getByRole('button', { name: 'Search Spotify' }).click();
	const spotify = page.getByRole('dialog', { name: 'Search Spotify' });
	await spotify.getByRole('searchbox').fill('Spotify album');
	await expect(spotify.getByRole('status')).toContainText('Spotify search failed');
	await expect(spotify.getByRole('button', { name: 'Enter manually' })).toBeVisible();
	await spotify.getByRole('button', { name: 'Retry search' }).click();
	await expect(spotify.getByRole('radio')).toHaveCount(names.length);
	expect(queries).toEqual(['Spotify album', 'Spotify album']);
	const results = spotify.getByRole('list');
	await expect(results).toHaveCSS('overflow-y', 'visible');
	const action = spotify.getByRole('button', { name: 'Use this album' });
	const footer = action.locator('..');
	const resultsPane = results.locator('xpath=ancestor::form/div[1]');
	await expect(resultsPane).toHaveCSS('overflow-y', 'auto');
	const paneBounds = await resultsPane.boundingBox();
	const footerBounds = await footer.boundingBox();
	expect(paneBounds!.y + paneBounds!.height).toBeLessThanOrEqual(footerBounds!.y);

	const last = results.getByRole('listitem').last();
	await last.scrollIntoViewIfNeeded();
	await expect(last).toBeInViewport();
	await last.getByText('Spotify album 15', { exact: true }).click();
	await expect(action).toBeInViewport();
	await expect(action).toBeEnabled();
	await spotify.getByRole('searchbox').fill('No results');
	await expect(action).toBeDisabled();
	await expect(spotify.getByRole('status')).toHaveText('No albums found.');
	await expect(spotify.getByRole('radio')).toHaveCount(0);
	await spotify.getByRole('searchbox').fill('Spotify album');
	await last.getByText('Spotify album 15', { exact: true }).click();
	await action.click();
	const add = page.getByRole('dialog', { name: 'Add album' });
	await expect(add.getByRole('textbox', { name: 'Album title' })).toHaveValue('Spotify album 15');
	await add.getByRole('button', { name: 'Add album' }).click();
	await expect(add.getByRole('alert')).toHaveText('Album has already been added');
});
