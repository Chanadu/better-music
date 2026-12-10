import { expect, test, type Locator } from '@playwright/test';
import { albums, artist, bounds, mockLibrary, openAlbums } from './support/library';

test.describe('on a touchscreen', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test('in-app links suppress touch menus and external links keep them', async ({ page }) => {
		await mockLibrary(page, albums, [{ ...artist, spotify_id: 'spotify-artist' }]);
		await page.goto('/artists');

		function menuCanceled(link: Locator, pointerType: 'touch' | 'mouse') {
			return link.evaluate((element, type) => {
				// A user may press the image or icon inside the link.
				const target = element.firstElementChild ?? element;
				return !target.dispatchEvent(
					new PointerEvent('contextmenu', { pointerType: type, bubbles: true, cancelable: true }),
				);
			}, pointerType);
		}

		const dock = page.getByRole('navigation', { name: 'Library' });
		const albumsTab = dock.getByRole('link', { name: 'Albums' });
		const artistRow = page.locator('a[href^="/artist?id="]');
		await expect(artistRow).toBeVisible();
		expect(await menuCanceled(albumsTab, 'touch')).toBe(true);
		expect(await menuCanceled(artistRow, 'touch')).toBe(true);
		expect(await menuCanceled(artistRow, 'mouse')).toBe(false);
		await expect(artistRow).toHaveCSS('user-select', 'none');

		await artistRow.tap();
		await expect(page).toHaveURL(/\/artist\?id=/);
		const spotify = page.getByRole('link', { name: 'Open in Spotify' });
		await expect(spotify).toBeVisible();
		expect(await menuCanceled(spotify, 'touch')).toBe(false);
	});

	test('a quick horizontal swipe from a row or cover switches tabs', async ({ page, context }) => {
		const { row, first } = await openAlbums(page);
		const createAlbum = page.getByRole('button', { name: 'Create album', exact: true });
		const createArtist = page.getByRole('button', { name: 'Create artist', exact: true });
		await expect(createAlbum).toBeVisible();
		const client = await context.newCDPSession(page);
		for (const source of [row, first.getByRole('link')]) {
			const box = await bounds(source);
			const y = box.y + box.height / 2;
			const x = box.x + box.width * 0.8;
			await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
			for (const distance of [36, 90, 150, 205]) {
				await client.send('Input.dispatchTouchEvent', {
					type: 'touchMove',
					touchPoints: [{ x: x - distance, y }],
				});
			}
			await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
			await expect(page).toHaveURL(/\/artists$/);
			await expect(createArtist).toBeVisible();
			await expect(createAlbum).toHaveCount(0);
			await page.goBack();
			await expect(page).toHaveURL(/\/albums$/);
			await expect(createAlbum).toBeVisible();
			await expect(row).toBeVisible();
		}
	});

	test('leaving a focused queue search preserves its results and scroll position', async ({ page, context }) => {
		const queued = Array.from({ length: 35 }, (_, index) => ({
			...albums[0],
			id: `00000000-0000-4000-8000-${String(10000 + index).padStart(12, '0')}`,
			title: `Queued Record ${index + 1}`,
			listened: false,
			listened_at: null,
			rating: null,
		}));
		await mockLibrary(page, queued);
		await page.goto('/listen');
		const listen = page.locator('[data-library-scroll][aria-label="Listen"]');
		const rows = listen.getByRole('list', { name: 'Listening queue' }).getByRole('link');
		await expect(rows).toHaveCount(35);
		await listen.getByRole('button', { name: 'Show queue search' }).tap();
		const search = listen.locator('input[type="search"]').filter({ visible: true });
		await search.fill('Queued Record');
		await listen.evaluate((section) => (section.scrollTop = 995));
		await expect(search).toBeFocused();
		await expect.poll(() => listen.evaluate((section) => section.scrollTop)).toBe(995);

		const client = await context.newCDPSession(page);
		await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y: 445 }] });
		for (const x of [275, 220, 155, 95]) {
			await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 445 }] });
		}
		await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await expect(page).toHaveURL(/\/more$/);
		await expect(listen).toHaveAttribute('inert', '');
		await expect(search).not.toBeFocused();

		await page.getByRole('navigation', { name: 'Library' }).getByRole('link', { name: 'Listen' }).press('Enter');
		await expect(page).toHaveURL(/\/listen$/);
		await expect(search).toHaveValue('Queued Record');
		await expect.poll(() => listen.evaluate((section) => section.scrollTop)).toBe(995);

		const viewportTop = (await bounds(listen)).y;
		const visibleRow = await rows.evaluateAll((links, top) => {
			return links.findIndex((link) => link.getBoundingClientRect().top >= top + 50);
		}, viewportTop);
		expect(visibleRow).toBeGreaterThan(-1);
		await rows.nth(visibleRow).tap();
		await expect(page).toHaveURL(/\/album\?/);
		expect(new URL(page.url()).searchParams.get('from')).toBe('/listen');
		await page.goBack();
		await expect(page).toHaveURL(/\/listen$/);
		await expect(search).toHaveValue('Queued Record');
		await expect.poll(() => listen.evaluate((section) => section.scrollTop)).toBe(995);
	});
});

test('mobile artwork extends into the top safe area while navigation stays below it', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await mockLibrary(
		page,
		albums.map((album) => ({ ...album, cover_url: '/pwa-icon-192.png' })),
	);
	for (const [url, artworkName] of [
		[`/album?id=${albums[0].id}&artist_id=${artist.id}`, 'First Album album cover'],
		[`/artist?id=${artist.id}`, 'Test Artist artist portrait'],
	]) {
		await page.goto(url);
		await page.addStyleTag({ content: '[data-library-shell] { --library-safe-top: 48px !important; }' });
		const artwork = page.getByRole('img', { name: artworkName });
		const back = page.getByRole('link', { name: /Go back/ });
		await expect(artwork).toBeVisible();
		expect((await bounds(artwork)).y).toBe(0);
		expect((await bounds(back)).y).toBeGreaterThanOrEqual(48);
	}
});

for (const [device, viewport] of [
	['mobile', { width: 390, height: 844 }],
	['desktop', { width: 1280, height: 1000 }],
] as const) {
	test(`album cover and placeholders have the same size on ${device}`, async ({ page }) => {
		const cases = [
			{ ...albums[0], cover_url: '/pwa-icon-192.png' },
			{ ...albums[1], cover_url: null },
			{ ...albums[2], cover_url: '/missing-cover.jpg' },
		];
		await page.setViewportSize(viewport);
		await page.route('**/missing-cover.jpg', (route) => route.fulfill({ status: 404, body: '' }));
		await mockLibrary(page, cases);

		const previews = [];
		for (const album of cases) {
			await page.goto(`/album?id=${album.id}&artist_id=${artist.id}`);
			const artwork = page.getByRole('img', { name: `${album.title} album cover` });
			await expect(artwork).toBeVisible();
			if (album === cases[0]) {
				await expect
					.poll(() => artwork.evaluate((image) => (image as HTMLImageElement).naturalWidth))
					.toBeGreaterThan(0);
			} else {
				await expect(artwork).toHaveText(album.title.charAt(0));
			}
			previews.push(await bounds(artwork));
		}
		expect(previews.slice(1)).toEqual([previews[0], previews[0]]);
	});
}

test('the mobile page canvas and browser chrome use the same Slate Glacier color', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await mockLibrary(page, albums);
	await page.goto('/albums');
	const shell = page.locator('[data-library-shell]');
	const canvas = await shell.evaluate((element) => getComputedStyle(element).backgroundColor);
	await expect(page.locator('html')).toHaveCSS('background-color', canvas);
	await expect(page.locator('body')).toHaveCSS('background-color', canvas);
	await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#20272e');
});

test('unknown pages and stale album links offer a return path', async ({ page }) => {
	await mockLibrary(page, albums);
	await page.goto('/unavailable-page');
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Return to Home' })).toHaveAttribute('href', '/');

	await page.goto(`/album?id=00000000-0000-4000-8000-000000000099&artist_id=${artist.id}&from=%2Flisten`);
	await expect(page.getByText('Album not found.')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Back to Listen' })).toHaveAttribute('href', '/listen');
});
