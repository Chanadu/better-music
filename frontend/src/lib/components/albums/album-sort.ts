import type { PodiumAlbum } from '$lib/scripts/album-podium.svelte';

const albumColumns = [
	{ label: 'Album', value: 'album', ascending: true },
	{ label: 'Artist', value: 'artist', ascending: true },
] as const;

export const historyColumns = [
	...albumColumns,
	{ label: 'Rating', value: 'rating', ascending: false },
	{ label: 'Listened on', shortLabel: 'Date', value: 'listened', ascending: false },
] as const;

export const queueColumns = [
	...albumColumns,
	{ label: 'Added on', shortLabel: 'Added', value: 'added', ascending: false },
] as const;

export type AlbumSort = (typeof historyColumns | typeof queueColumns)[number]['value'];

export function sortAlbums(items: PodiumAlbum[], sort: AlbumSort, reversed: boolean) {
	const direction = reversed ? -1 : 1;

	return items.sort((a, b) => {
		switch (sort) {
			case 'artist':
				return direction * (a.artist ?? '').localeCompare(b.artist ?? '');
			case 'album':
				return direction * a.album.title.localeCompare(b.album.title);
			case 'added':
				return direction * (Date.parse(b.album.created_at) - Date.parse(a.album.created_at));
			case 'listened':
			case 'rating': {
				const first = sort === 'rating' ? (a.album.rating ?? NaN) : Date.parse(a.album.listened_at ?? '');
				const second = sort === 'rating' ? (b.album.rating ?? NaN) : Date.parse(b.album.listened_at ?? '');

				if (!Number.isFinite(first)) return Number.isFinite(second) ? 1 : 0;
				if (!Number.isFinite(second)) return -1;

				return direction * (second - first);
			}
		}
	});
}
