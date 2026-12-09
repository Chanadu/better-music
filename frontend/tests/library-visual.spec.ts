import { expect, test, type Page } from '@playwright/test';
import { albums, mockLibrary } from './support/library';

const accountEmail = 'listener@example.com';
const queuedAlbum = {
	...albums[0],
	id: '00000000-0000-4000-8000-000000000014',
	title: 'Fifth Album',
	listened: false,
	listened_at: null,
	rating: null,
};

const screens = [
	{
		name: 'home',
		url: '/',
		ready: (page: Page) =>
			page
				.getByRole('region', { name: 'Next up' })
				.getByRole('link', { name: 'View Fifth Album' })
				.and(page.locator('a[href$="&from=%2F"]')),
	},
	{
		name: 'albums',
		url: '/albums',
		ready: (page: Page) =>
			page.getByRole('region', { name: 'Listening history' }).getByRole('link', { name: /Fourth Album/ }),
	},
	{
		name: 'artists',
		url: '/artists',
		ready: (page: Page) => page.getByRole('link', { name: /Test Artist/ }).and(page.locator('a[href^="/artist?"]')),
	},
	{
		name: 'listen',
		url: '/listen',
		ready: (page: Page) =>
			page.getByRole('list', { name: 'Listening queue' }).getByRole('link', { name: 'View Fifth Album' }),
	},
	{ name: 'more', url: '/more', ready: (page: Page) => page.getByText('Library is up to date', { exact: true }) },
];

for (const [layout, viewport, isMobile] of [
	['desktop', { width: 1280, height: 1000 }, false],
	['mobile', { width: 390, height: 844 }, true],
] as const) {
	test.describe(layout, () => {
		// The committed Chromium images are rendered on Linux, as in CI.
		test.skip(process.platform !== 'linux', 'Visual baselines use Linux font rendering');
		test.use({
			viewport,
			isMobile,
			hasTouch: isMobile,
			locale: 'en-US',
			timezoneId: 'UTC',
			reducedMotion: 'reduce',
		});

		for (const { name, url, ready } of screens) {
			test(`${name} matches its screenshot baseline`, async ({ page }) => {
				await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'));
				await mockLibrary(page, [...albums, queuedAlbum]);
				await page.route('**/api/account', (route) => route.fulfill({ json: { email: accountEmail } }));
				await page.goto(url);
				await expect(ready(page)).toBeVisible();
				if (name === 'more') {
					await expect(page.getByText(accountEmail, { exact: true })).toBeVisible();
					await expect(page.getByRole('heading', { name: 'Rating distribution' })).toBeVisible();
				}

				// Keep the default sans-serif font consistent across Linux distributions.
				await page.addStyleTag({ content: ':root { --font-sans: Arial, sans-serif; }' });
				await expect(page).toHaveScreenshot(`${name}-${layout}.png`, {
					// Allow minor desktop rasterization differences between Linux environments.
					maxDiffPixels: isMobile ? 0 : 100,
				});
			});
		}
	});
}
