import { expect, test } from '@playwright/test';
import type { PushLibraryRequest } from '../src/lib/scripts/generated/api';
import { accountEmail, albums, mockLibrary } from './support/library';

test('the first download keeps library views from presenting an empty library', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const queued = { ...albums[0], listened: false, rating: null, listened_at: null };
	await mockLibrary(page, [queued]);
	const download = Promise.withResolvers<void>();
	await page.route('**/api/sync/*/pull', async (route) => {
		await download.promise;
		await route.fallback();
	});
	await page.goto('/listen');
	const status = page.getByRole('status').filter({ hasText: 'Downloading your library' });

	try {
		await expect(status).toBeVisible();
		await expect(page.getByText('Nothing in your queue')).toHaveCount(0);
		await page.getByRole('link', { name: 'Library data', exact: true }).click();
		await expect(page).toHaveURL(/\/more#more-library-data$/);
		const sync = page.getByRole('region', { name: 'Library sync' });
		await expect(sync.getByRole('status')).toHaveText('Downloading library…');
		await expect(page.getByText('Current queue', { exact: true })).toHaveCount(0);
	} finally {
		download.resolve();
	}

	await expect(status).toHaveCount(0);
	await page.getByRole('navigation', { name: 'Library' }).getByRole('link', { name: 'Listen' }).click();
	await expect(page.getByRole('list', { name: 'Listening queue' }).getByText(queued.title)).toBeVisible();
});

test('a confirmed empty library can reopen offline and explains blocked account actions', async ({ page, context }) => {
	await mockLibrary(page, [], []);
	await page.goto('/more');
	const sync = page.getByRole('region', { name: 'Library sync' });
	await expect(sync.getByText('Library is up to date')).toBeVisible();
	await expect(page.getByText(accountEmail, { exact: true })).toBeVisible();

	await context.setOffline(true);
	const account = page.getByRole('region', { name: 'Personal details' });
	await expect(account.getByText('Connect to the internet to manage your account.')).toBeVisible();
	await expect(account.getByRole('button', { name: 'Sign out' })).toBeDisabled();

	await context.setOffline(false);
	await page.route('**/api/auth/session/refresh', (route) => route.abort('internetdisconnected'));
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'onLine', { get: () => false });
	});
	await page.goto('/listen');
	await expect(page.getByText('Offline. Changes stay saved on this device.')).toBeVisible();
	await expect(page.getByText('Nothing in your queue')).toBeVisible();
});

test('sync recovery confirms the named record before deleting it', async ({ page }) => {
	const [album] = albums;
	await mockLibrary(page, [album]);
	const deletedIds = new Set<string>();
	await page.route('**/api/sync/albums/push', (route) => {
		const { rows } = route.request().postDataJSON() as PushLibraryRequest;
		const deleted = rows?.filter(({ newDocumentState }) => newDocumentState._deleted);
		if (deleted?.length) {
			for (const { newDocumentState } of deleted) deletedIds.add(newDocumentState.id);
			return route.fulfill({ json: [] });
		}
		return route.fulfill({
			status: 409,
			json: { error: 'Change could not sync', failures: [{ id: album.id, error: 'This title is in use' }] },
		});
	});
	await page.goto(`/album?id=${album.id}&artist_id=${album.artist_id}`);
	await page.getByRole('button', { name: 'Edit album' }).click();
	const edit = page.getByRole('dialog', { name: 'Edit album' });
	await edit.getByRole('textbox', { name: 'Album title' }).fill('Saved locally');
	await edit.getByRole('button', { name: 'Save changes' }).click();
	await page.getByRole('link', { name: 'Library data', exact: true }).click();

	const sync = page.getByRole('region', { name: 'Library sync' });
	const remove = sync.getByRole('button', { name: 'Remove record' });
	await remove.click();
	const confirm = page.getByRole('dialog', { name: 'Remove library record?' });
	await expect(confirm).toContainText('“Saved locally” will be removed from your library');
	await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
	expect(deletedIds.size).toBe(0);
	await confirm.getByRole('button', { name: 'Cancel' }).click();
	await expect(remove).toBeFocused();
	expect(deletedIds.size).toBe(0);

	await remove.click();
	await confirm.getByRole('button', { name: 'Remove record' }).click();
	await expect.poll(() => [...deletedIds]).toEqual([album.id]);
	await expect(confirm).toHaveCount(0);
	await expect(remove).toHaveCount(0);
});
