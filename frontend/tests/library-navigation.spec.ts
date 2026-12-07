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
			await page.goBack();
			await expect(page).toHaveURL(/\/albums$/);
			await expect(row).toBeVisible();
		}
	});
});
