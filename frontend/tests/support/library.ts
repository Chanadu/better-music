import { expect, type Locator, type Page } from '@playwright/test';
import type { Album, AlbumPodium, Artist, PullLibraryRequest } from '../../src/lib/scripts/generated/api';

const userId = '00000000-0000-4000-8000-000000000001';
const createdAt = '2026-01-01T00:00:00Z';
export const accountEmail = 'listener@example.com';
export const artist: Artist = {
	id: '00000000-0000-4000-8000-000000000002',
	name: 'Test Artist',
	created_at: createdAt,
	edited_at: createdAt,
	cover_url: null,
	spotify_id: null,
	_deleted: false,
};
export const albums: Album[] = ['First Album', 'Second Album', 'Third Album', 'Fourth Album'].map((title, index) => ({
	id: `00000000-0000-4000-8000-00000000001${index}`,
	artist_id: artist.id,
	title,
	rating: 5 - index,
	listened: true,
	listened_at: createdAt,
	created_at: createdAt,
	edited_at: createdAt,
	year: null,
	comment: null,
	cover_url: null,
	spotify_id: null,
	_deleted: false,
}));

export async function mockLibrary(page: Page, library: Album[], artists = [artist]) {
	await page.addInitScript((id) => localStorage.setItem('betterMusicUserId', id), userId);
	await page.route('**/api/account', (route) => {
		if (route.request().method() !== 'GET') return route.fallback();
		return route.fulfill({ json: { email: accountEmail } });
	});

	await page.route('**/api/auth/session/refresh', (route) =>
		route.fulfill({
			json: {},
			headers: {
				'front-token': Buffer.from(
					JSON.stringify({ uid: userId, ate: Date.now() + 3600_000, up: {} }),
				).toString('base64'),
			},
		}),
	);
	await page.route('**/api/sync/*/pull', (route) => {
		const { checkpoint } = route.request().postDataJSON() as PullLibraryRequest;
		const documents = route.request().url().endsWith('/artists/pull') ? artists : library;
		return route.fulfill({
			json: {
				checkpoint: { epoch: userId, sequence: String(documents.length) },
				documents: checkpoint ? [] : documents,
			},
		});
	});

	let saved: AlbumPodium = { revision: 0, custom: false, slots: ['', '', ''] };
	await page.route('**/api/account/album-podium', (route) => {
		if (route.request().method() === 'PUT') {
			const update = route.request().postDataJSON() as AlbumPodium;
			saved = { ...update, revision: update.revision + 1 };
		}
		return route.fulfill({ json: saved });
	});
}

export async function openAlbums(page: Page, library = albums) {
	await mockLibrary(page, library);
	await page.goto('/albums');

	const history = page.getByRole('region', { name: 'Listening history' });
	const row = history.getByRole('link', { name: /Fourth Album/ });
	await expect(row).toHaveAttribute('aria-keyshortcuts', '1 2 3');
	const podium = page.getByRole('region', { name: 'Albums podium' });
	return { row, podium, first: podium.getByRole('listitem', { name: 'Spot 1' }) };
}

export async function bounds(locator: Locator) {
	const box = await locator.boundingBox();
	if (!box) throw new Error('Expected the element to have a bounding box');
	return box;
}
