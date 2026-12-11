import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import {
	albumHeading,
	createAccount,
	createSyncedAlbum,
	pullAlbums,
	pullLibrary,
	renameAlbum,
	signIn,
	submitSignIn,
} from './support/library';
import { test } from './support/second-device';

test('an offline edit waits for the original account after session revocation', async ({ page, secondDevice }) => {
	test.setTimeout(90_000);
	const { email, album, url, before } = await createSyncedAlbum(page);
	const title = 'Draft saved before session revocation';
	await page.context().setOffline(true);
	await renameAlbum(page, title);

	// Revoke the exact session in a separate cookie jar, leaving the offline device untouched.
	await secondDevice.context().addCookies(await page.context().cookies());
	const session = await secondDevice.request.get('/api/session');
	await expect(session).toBeOK();
	const { user_id } = await session.json();
	const revoke = await secondDevice.request.post('/api/auth/signout', {
		headers: { rid: 'session', 'X-Better-Music-Account': user_id },
	});
	await expect(revoke).toBeOK();
	expect(await revoke.json()).toMatchObject({ status: 'OK' });
	expect((await page.request.get('/api/session')).status()).toBe(401);
	const otherEmail = await createAccount(secondDevice);

	await page.context().setOffline(false);
	await page.getByRole('link', { name: 'More', exact: true }).click();
	await expect(page.getByRole('link', { name: 'Sign in again' })).toBeVisible({ timeout: 35_000 });
	await submitSignIn(page, otherEmail);
	await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
	expect((await pullAlbums(secondDevice)).documents).toEqual([]);

	await page.goto(url);
	await expect(albumHeading(page, title)).toBeVisible();
	await signIn(page, email);
	const updated = { ...album, title };
	await expect
		.poll(async () => (await pullAlbums(page)).documents, { timeout: 30_000 })
		.toEqual([expect.objectContaining(updated)]);
	const after = await pullAlbums(page);
	expect(after.checkpoint).toEqual({
		epoch: before.checkpoint.epoch,
		sequence: String(BigInt(before.checkpoint.sequence) + 1n),
	});
	expect((await pullAlbums(secondDevice)).documents).toEqual([]);
});

test('a library export restores into another account and re-import keeps the same records', async ({
	page,
	secondDevice,
}) => {
	test.setTimeout(75_000);
	const { album } = await createSyncedAlbum(page);
	const comment = 'A note from the original library';
	const listenedAt = '2024-02-29';
	await page.getByRole('button', { name: 'Edit album', exact: true }).click();
	const edit = page.getByRole('dialog', { name: 'Edit album' });
	await edit.getByRole('switch', { name: 'Listened', exact: true }).press('Space');
	await edit.getByRole('radio', { name: '4 stars', exact: true }).press('Space');
	await edit.getByLabel('Listened on').fill(listenedAt);
	await edit.getByPlaceholder('Add a note…').fill(comment);
	await edit.getByRole('button', { name: 'Save changes' }).click();
	await expect(edit).toBeHidden();
	const restoredFields = {
		title: album.title,
		rating: 4,
		listened: true,
		listened_at: listenedAt,
		comment,
		_deleted: false,
	};
	await expect
		.poll(async () => (await pullAlbums(page)).documents, { timeout: 15_000 })
		.toEqual([expect.objectContaining({ ...restoredFields, id: album.id })]);

	await page.getByRole('link', { name: 'More', exact: true }).click();
	await page.getByRole('button', { name: 'Export library', exact: true }).click();
	const downloadPromise = page.waitForEvent('download');
	const exportDialog = page.getByRole('dialog', { name: 'Export library' });
	await exportDialog.getByRole('button', { name: 'Export library', exact: true }).click();
	const download = await downloadPromise;
	const file = {
		name: download.suggestedFilename(),
		mimeType: 'application/json',
		buffer: await readFile(await download.path()),
	};

	await createAccount(secondDevice);
	expect((await pullAlbums(secondDevice)).documents).toEqual([]);
	await secondDevice.getByRole('link', { name: 'More', exact: true }).click();
	let restoredAlbumId: string | undefined;
	let restoredArtistId: string | undefined;
	for (const [added, overwritten] of [
		[2, 0],
		[0, 2],
	]) {
		await secondDevice.getByRole('button', { name: 'Import library', exact: true }).click();
		const warning = secondDevice.getByRole('dialog', { name: 'Overwrite matching library records?' });
		const chooserPromise = secondDevice.waitForEvent('filechooser');
		await warning.getByRole('button', { name: 'Choose file' }).click();
		await (await chooserPromise).setFiles(file);
		const review = secondDevice.getByRole('dialog', { name: 'Review import' });
		await review.getByRole('button', { name: 'Import and overwrite' }).click();
		await expect(
			secondDevice.getByText(`Added: ${added}. Overwritten: ${overwritten}.`, { exact: false }),
		).toBeVisible();
		const sync = secondDevice.getByRole('region', { name: 'Library sync' });
		await expect(sync.getByRole('status')).toHaveText('Library is up to date', { timeout: 30_000 });

		const { documents: artists } = await pullLibrary(secondDevice, 'artists');
		expect(artists).toEqual([expect.objectContaining({ name: 'First artist', _deleted: false })]);
		restoredArtistId ??= artists[0].id;
		expect(artists[0].id).toBe(restoredArtistId);
		const { documents: albums } = await pullAlbums(secondDevice);
		expect(albums).toEqual([expect.objectContaining({ ...restoredFields, artist_id: restoredArtistId })]);
		restoredAlbumId ??= albums[0].id;
		expect(albums[0].id).toBe(restoredAlbumId);
		expect(restoredAlbumId).not.toBe(album.id);
	}

	await secondDevice.getByRole('link', { name: 'Albums', exact: true }).click();
	const history = secondDevice.getByRole('region', { name: 'Listening history' });
	await history.getByRole('link', { name: new RegExp(album.title) }).click();
	await expect(albumHeading(secondDevice, album.title)).toBeVisible();
	await expect(secondDevice.getByText(comment, { exact: true })).toBeVisible();
});
