import { expect, test } from '@playwright/test';
import { albums, openAlbums } from './support/library';

test('library search ranks matches offline and restores the selected sort', async ({ page, context }) => {
	await openAlbums(page, [
		...albums,
		{
			...albums[0],
			id: '00000000-0000-4000-8000-000000000050',
			title: 'Queued Record',
			listened: false,
			rating: null,
			listened_at: null,
		},
	]);

	const history = page.getByRole('region', { name: 'Listening history' });
	const rows = history.getByRole('link');
	await history.getByRole('button', { name: /^Sort by Rating/ }).click();
	await expect(rows.first()).toContainText('First Album');

	await page.goto('/artists');
	const artistSearch = page.getByRole('searchbox', { name: 'Search artists' });
	await expect(page.getByText('Test Artist', { exact: true })).toBeVisible();
	await artistSearch.fill('Test Artsit');
	await expect(page.getByText('Test Artist', { exact: true })).toBeVisible();

	await page.goto('/listen');
	const queueSearch = page.getByPlaceholder('album name...');
	await expect(page.getByRole('link', { name: 'View Queued Record' })).toBeVisible();
	await queueSearch.fill('Queud Recrd');
	await expect(page.getByRole('link', { name: 'View Queued Record' })).toBeVisible();

	await page.goto('/albums');
	await expect(rows).toHaveCount(4);
	await context.setOffline(true);
	const search = page.getByRole('searchbox', { name: 'Search albums' }).filter({ visible: true });
	await search.fill('Test Artsit');
	await expect(rows).toHaveCount(4);
	await search.fill('Fourth Album');
	await expect(rows).toHaveCount(2);
	await expect(rows.first()).toContainText('Fourth Album');
	await expect(rows.last()).toContainText('First Album');
	await search.fill('Forth Albm');
	await expect(rows.filter({ hasText: 'Fourth Album' })).toBeVisible();
	await search.fill('zzzzzzzz');
	await expect(page.getByText('No albums found')).toBeVisible();
	await search.fill('   ');
	await expect(rows).toHaveCount(4);
	await expect(rows.first()).toContainText('First Album');
});
