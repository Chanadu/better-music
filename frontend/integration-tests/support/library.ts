import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import type { PullLibraryResponse } from '../../src/lib/scripts/generated/api';

const password = 'Offline-sync-test-123!';

// The API client shares the authenticated cookies and stays online when Chromium goes offline.
export async function pullLibrary(page: Page, kind: 'artists' | 'albums'): Promise<PullLibraryResponse> {
	const response = await page.request.post(`/api/sync/${kind}/pull`, {
		data: { checkpoint: null, limit: 10 },
		headers: { rid: 'session' },
	});
	await expect(response).toBeOK();
	return response.json();
}

export const pullAlbums = (page: Page) => pullLibrary(page, 'albums');

export async function createAccount(page: Page) {
	const email = `sync-${randomUUID()}@example.com`;

	await page.goto('/create-account');
	await page.getByLabel('Email address').fill(email);
	await page.getByLabel('Password', { exact: true }).fill(password);
	await page.getByLabel('Confirm password', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page).toHaveURL('/');
	return email;
}

export async function createSyncedAlbum(page: Page) {
	const title = 'First record';
	const email = await createAccount(page);

	await page.getByRole('button', { name: 'Create album', exact: true }).click();
	const addAlbum = page.getByRole('dialog', { name: 'Add album' });
	await addAlbum.getByRole('textbox', { name: 'Album title' }).fill(title);
	await addAlbum.getByRole('button', { name: 'Create artist' }).click();
	const addArtist = page.getByRole('dialog', { name: 'Create artist' });
	await addArtist.getByRole('textbox', { name: 'Artist name' }).fill('First artist');
	await addArtist.getByRole('button', { name: 'Create artist' }).click();
	await addAlbum.getByRole('button', { name: 'Add album' }).click();
	const nextUp = page.getByRole('region', { name: 'Next up', exact: true });
	await nextUp.getByRole('link', { name: `View ${title}`, exact: true }).click();
	await expect(page).toHaveURL((url) => url.pathname === '/album');
	await expect(albumHeading(page, title)).toBeVisible();
	const url = page.url();
	const id = new URL(url).searchParams.get('id');
	expect(id).toBeTruthy();

	const album = { id, title, _deleted: false };
	await expect
		.poll(async () => (await pullAlbums(page)).documents, { timeout: 15_000 })
		.toEqual([expect.objectContaining(album)]);
	return { email, album, url, before: await pullAlbums(page) };
}

export async function submitSignIn(page: Page, email: string) {
	await page.goto('/login');
	await page.getByLabel('Email address').fill(email);
	await page.getByLabel('Password', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function signIn(page: Page, email: string) {
	await submitSignIn(page, email);
	await expect(page).toHaveURL('/');
}

export const albumHeading = (page: Page, title: string) => page.getByRole('heading', { name: title, level: 1 });

export async function renameAlbum(page: Page, title: string) {
	await page.getByRole('button', { name: 'Edit album', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Edit album' });
	await dialog.getByRole('textbox', { name: 'Album title' }).fill(title);
	await dialog.getByRole('button', { name: 'Save changes' }).click();
	await expect(albumHeading(page, title)).toBeVisible();
}
