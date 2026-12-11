import { expect } from '@playwright/test';
import { albumHeading, createSyncedAlbum, pullAlbums, renameAlbum, signIn } from './support/library';
import { test } from './support/second-device';

test('two devices converge on the newer edit to the same album', async ({ page, secondDevice }) => {
	test.setTimeout(75_000);
	const { email, album, url, before } = await createSyncedAlbum(page);
	await signIn(secondDevice, email);
	await secondDevice.goto(url);
	await expect(albumHeading(secondDevice, album.title)).toBeVisible();

	// Keep the second device on the original server revision while it makes an earlier edit.
	await secondDevice.context().setOffline(true);
	const olderTitle = 'Earlier offline edit';
	await renameAlbum(secondDevice, olderTitle);
	expect(await pullAlbums(page)).toEqual(before);

	const newerTitle = 'Newer online edit';
	await renameAlbum(page, newerTitle);
	const winner = { ...album, title: newerTitle };
	await expect
		.poll(async () => (await pullAlbums(page)).documents, { timeout: 15_000 })
		.toEqual([expect.objectContaining(winner)]);
	await expect(albumHeading(secondDevice, olderTitle)).toBeVisible();

	await secondDevice.context().setOffline(false);
	await expect(albumHeading(secondDevice, newerTitle)).toBeVisible({ timeout: 35_000 });
	await expect(albumHeading(page, newerTitle)).toBeVisible();

	const after = await pullAlbums(secondDevice);
	expect(after.documents).toEqual([expect.objectContaining(winner)]);
	expect(after.checkpoint).toEqual({
		epoch: before.checkpoint.epoch,
		sequence: String(BigInt(before.checkpoint.sequence) + 1n),
	});
});

test('a newer offline edit replaces the earlier server edit on both devices', async ({ page, secondDevice }) => {
	test.setTimeout(75_000);
	const { email, album, url, before } = await createSyncedAlbum(page);
	await signIn(secondDevice, email);
	await secondDevice.goto(url);
	await expect(albumHeading(secondDevice, album.title)).toBeVisible();
	await secondDevice.context().setOffline(true);

	const olderTitle = 'Earlier online edit';
	await renameAlbum(page, olderTitle);
	await expect
		.poll(async () => (await pullAlbums(page)).documents, { timeout: 15_000 })
		.toEqual([expect.objectContaining({ ...album, title: olderTitle })]);
	await expect(albumHeading(secondDevice, album.title)).toBeVisible();

	const newerTitle = 'Newer offline edit';
	await renameAlbum(secondDevice, newerTitle);
	await secondDevice.context().setOffline(false);
	const winner = { ...album, title: newerTitle };
	await expect
		.poll(async () => (await pullAlbums(secondDevice)).documents, { timeout: 35_000 })
		.toEqual([expect.objectContaining(winner)]);
	await page.reload();
	await expect(albumHeading(page, newerTitle)).toBeVisible();
	await expect(albumHeading(secondDevice, newerTitle)).toBeVisible();
	expect((await pullAlbums(page)).checkpoint).toEqual({
		epoch: before.checkpoint.epoch,
		sequence: String(BigInt(before.checkpoint.sequence) + 2n),
	});
});

for (const staleEdit of [false, true]) {
	test(
		staleEdit ?
			'an older offline edit cannot resurrect a deleted album'
		:	'a deleted album disappears from the other device when it reconnects',
		async ({ page, secondDevice }) => {
			test.setTimeout(75_000);
			const { email, album, url, before } = await createSyncedAlbum(page);
			await signIn(secondDevice, email);
			await secondDevice.goto(url);
			await expect(albumHeading(secondDevice, album.title)).toBeVisible();
			await secondDevice.context().setOffline(true);
			const cachedTitle = staleEdit ? 'Older offline title' : album.title;
			if (staleEdit) await renameAlbum(secondDevice, cachedTitle);

			await page.getByRole('button', { name: 'Delete album', exact: true }).click();
			const dialog = page.getByRole('dialog', { name: 'Delete album?' });
			await dialog.getByRole('button', { name: 'Delete album', exact: true }).click();
			await expect(dialog).toBeHidden();

			const deleted = { ...album, _deleted: true };
			await expect
				.poll(async () => (await pullAlbums(page)).documents, { timeout: 15_000 })
				.toEqual([expect.objectContaining(deleted)]);
			await expect(albumHeading(secondDevice, cachedTitle)).toBeVisible();

			await secondDevice.context().setOffline(false);
			await expect(secondDevice.getByText('Album not found.', { exact: true })).toBeVisible({ timeout: 35_000 });
			await secondDevice.reload();
			await expect(secondDevice.getByText('Album not found.', { exact: true })).toBeVisible();
			await expect(albumHeading(secondDevice, cachedTitle)).toHaveCount(0);

			const after = await pullAlbums(secondDevice);
			expect(after.documents).toEqual([expect.objectContaining(deleted)]);
			expect(after.checkpoint).toEqual({
				epoch: before.checkpoint.epoch,
				sequence: String(BigInt(before.checkpoint.sequence) + 1n),
			});
		},
	);
}
