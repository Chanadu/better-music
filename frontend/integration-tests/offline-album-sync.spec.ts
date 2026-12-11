import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { PullLibraryResponse } from '../src/lib/scripts/generated/api';

test('an offline album edit survives reload and syncs exactly once', async ({ page, context }) => {
	test.setTimeout(60_000);
	const originalTitle = 'First record';
	const editedTitle = 'Edited while offline';
	const password = 'Offline-sync-test-123!';

	await page.goto('/create-account');
	await page.getByLabel('Email address').fill(`sync-${randomUUID()}@example.com`);
	await page.getByLabel('Password', { exact: true }).fill(password);
	await page.getByLabel('Confirm password', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page).toHaveURL('/');

	const nextUp = page.getByRole('region', { name: 'Next up', exact: true });
	await nextUp.getByRole('button', { name: 'Add album' }).click();
	const addAlbum = page.getByRole('dialog', { name: 'Add album' });
	await addAlbum.getByRole('textbox', { name: 'Album title' }).fill(originalTitle);
	await addAlbum.getByRole('button', { name: 'Create artist' }).click();
	const addArtist = page.getByRole('dialog', { name: 'Create artist' });
	await addArtist.getByRole('textbox', { name: 'Artist name' }).fill('First artist');
	await addArtist.getByRole('button', { name: 'Create artist' }).click();
	await addAlbum.getByRole('button', { name: 'Add album' }).click();
	await nextUp.getByRole('link', { name: `View ${originalTitle}`, exact: true }).click();
	await expect(page).toHaveURL((url) => url.pathname === '/album');
	await expect(page.getByRole('heading', { name: originalTitle })).toBeVisible();
	const albumID = new URL(page.url()).searchParams.get('id');
	expect(albumID).toBeTruthy();

	// The API client shares the authenticated cookies and stays online when Chromium goes offline.
	async function pullAlbums(): Promise<PullLibraryResponse> {
		const response = await page.request.post('/api/sync/albums/pull', {
			data: { checkpoint: null, limit: 10 },
			headers: { rid: 'session' },
		});
		await expect(response).toBeOK();
		return response.json();
	}

	const originalAlbum = { id: albumID, title: originalTitle, _deleted: false };
	await expect
		.poll(async () => (await pullAlbums()).documents, { timeout: 15_000 })
		.toEqual([expect.objectContaining(originalAlbum)]);
	const before = await pullAlbums();
	await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active !== null, undefined, {
		timeout: 15_000,
	});
	await page.reload();
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 5_000 });

	await context.setOffline(true);
	await page.getByRole('button', { name: 'Edit album', exact: true }).click();
	const editAlbum = page.getByRole('dialog', { name: 'Edit album' });
	await editAlbum.getByRole('textbox', { name: 'Album title' }).fill(editedTitle);
	await editAlbum.getByRole('button', { name: 'Save changes' }).click();
	const heading = page.getByRole('heading', { name: editedTitle });
	await expect(heading).toBeVisible();
	await page.reload();
	await expect(heading).toBeVisible();
	expect(await pullAlbums()).toEqual(before);

	await context.setOffline(false);
	const updatedAlbum = { ...originalAlbum, title: editedTitle };
	await expect
		.poll(async () => (await pullAlbums()).documents, { timeout: 35_000 })
		.toEqual([expect.objectContaining(updatedAlbum)]);
	await page.getByRole('link', { name: 'More', exact: true }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Library is up to date' })).toBeVisible();

	const after = await pullAlbums();
	expect(after.documents).toEqual([expect.objectContaining(updatedAlbum)]);
	expect(after.checkpoint).toEqual({
		epoch: before.checkpoint.epoch,
		sequence: String(BigInt(before.checkpoint.sequence) + 1n),
	});
});
