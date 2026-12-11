import { expect, test } from '@playwright/test';
import { albumHeading, createSyncedAlbum, pullAlbums, renameAlbum } from './support/library';

test('an offline album edit survives reload and syncs exactly once', async ({ page, context }) => {
	test.setTimeout(60_000);
	const editedTitle = 'Edited while offline';
	const { album: originalAlbum, before } = await createSyncedAlbum(page);
	await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active !== null, undefined, {
		timeout: 15_000,
	});
	await page.reload();
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 5_000 });

	await context.setOffline(true);
	await renameAlbum(page, editedTitle);
	await page.reload();
	await expect(albumHeading(page, editedTitle)).toBeVisible();
	expect(await pullAlbums(page)).toEqual(before);

	await context.setOffline(false);
	const updatedAlbum = { ...originalAlbum, title: editedTitle };
	await expect
		.poll(async () => (await pullAlbums(page)).documents, { timeout: 35_000 })
		.toEqual([expect.objectContaining(updatedAlbum)]);
	await page.getByRole('link', { name: 'More', exact: true }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Library is up to date' })).toBeVisible();

	const after = await pullAlbums(page);
	expect(after.documents).toEqual([expect.objectContaining(updatedAlbum)]);
	expect(after.checkpoint).toEqual({
		epoch: before.checkpoint.epoch,
		sequence: String(BigInt(before.checkpoint.sequence) + 1n),
	});
});
