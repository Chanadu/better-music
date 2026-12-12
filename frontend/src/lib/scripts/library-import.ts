import { albumsLibrary, artistsLibrary, getDatabaseData } from './database';
import { sessionGuard } from './auth';
import { LIBRARY_EXPORT_FORMAT_VERSION, type ExportAlbum, type ExportArtist } from './library-export';
import type { DatabaseData, EntityId } from './types';
import { isAlbumRating, isAlbumYear, isLibraryName } from './library-validation';

export type ImportedLibrary = {
	artists: ExportArtist[];
	albums: ExportAlbum[];
	convertsLegacyRatings: boolean;
};

export function parseLibraryImport(text: string): ImportedLibrary {
	let data: unknown;

	try {
		data = JSON.parse(text);
	} catch {
		throw new Error('Choose a valid JSON file.');
	}

	const fail = (message: string): never => {
		throw new Error(message);
	};

	const object = (value: unknown): Record<string, unknown> => {
		if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
			return value as Record<string, unknown>;
		}

		return fail('Invalid library record.');
	};

	const root = object(data);

	const version = root.format_version;
	if (
		root.application !== 'better-music' ||
		(version !== 1 && version !== 2 && version !== LIBRARY_EXPORT_FORMAT_VERSION)
	) {
		fail('Choose a Better Music JSON export (format version 1, 2, or 3).');
	}
	const legacy = version === 1 || version === 2;
	const maximumRating = legacy ? 10 : 5;

	const library = object(root.library);

	if (!Array.isArray(library.artists) || !Array.isArray(library.albums)) {
		fail('Missing artists or albums.');
	}

	const id = (value: unknown): EntityId => {
		if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
			return String(value);
		}

		if (typeof value === 'string' && /^(?:local:.+|[0-9a-f]{8}-[0-9a-f-]{27})$/i.test(value)) {
			return value as EntityId;
		}

		return fail('Invalid record ID.');
	};

	const name = (value: unknown): string => {
		if (!isLibraryName(value)) {
			return fail('Artist names and album titles must contain 1 to 4096 characters.');
		}

		return value.trim();
	};

	const nullableString = (value: unknown): string | null => {
		if (value == null) {
			return null;
		}

		if (typeof value === 'string') {
			return value;
		}

		return fail('Invalid text field.');
	};

	const date = (value: unknown, allowDateOnly = false): string | null => {
		const result = nullableString(value);
		if (result === null) return null;

		const timestamp = Date.parse(result);
		if (!Number.isFinite(timestamp)) fail('Invalid date.');
		if (allowDateOnly && /^\d{4}-\d{2}-\d{2}$/.test(result)) {
			if (new Date(timestamp).toISOString().slice(0, 10) !== result) fail('Invalid date.');
		} else if (!/^\d{4}-\d{2}-\d{2}T/.test(result)) {
			fail('Invalid date.');
		}

		return result;
	};

	const artistIds = new Set<EntityId>();
	const artistNames = new Set<string>();

	const artists = (library.artists as unknown[]).map((value) => {
		const row = object(value);
		const artist = {
			id: id(row.id),
			name: name(row.name),
			cover_url: nullableString(row.cover_url),
			spotify_id: nullableString(row.spotify_id),
			created_at: date(row.created_at) ?? '',
		};

		if (artistIds.has(artist.id) || artistNames.has(artist.name.toLowerCase())) {
			fail('Duplicate artist in the file.');
		}

		artistIds.add(artist.id);
		artistNames.add(artist.name.toLowerCase());
		return artist;
	});

	const albumIds = new Set<EntityId>();
	const albumNames = new Set<string>();

	const albums = (library.albums as unknown[]).map((value) => {
		const row = object(value);
		const albumId = id(row.id),
			artistId = id(row.artist_id),
			title = name(row.title);

		if (!artistIds.has(artistId)) {
			fail('An album references a missing artist.');
		}

		const key = JSON.stringify([artistId, title.toLowerCase()]);

		if (albumIds.has(albumId) || albumNames.has(key)) {
			fail('Duplicate album in the file.');
		}

		albumIds.add(albumId);
		albumNames.add(key);

		if (typeof row.listened !== 'boolean') {
			fail('Invalid listening status.');
		}

		const rating = row.rating;
		if (rating != null && !isAlbumRating(rating, maximumRating)) {
			fail(`Ratings in format version ${version} must be integers from 1 to ${maximumRating}.`);
		}

		if (row.year != null && !isAlbumYear(row.year)) {
			fail('Invalid album year.');
		}

		const listenedAt = date(row.listened_at, true);
		if (!row.listened && (row.rating != null || listenedAt !== null)) {
			fail('Unlistened albums cannot have ratings or listening dates.');
		}

		return {
			id: albumId,
			artist_id: artistId,
			title,
			cover_url: nullableString(row.cover_url),
			spotify_id: nullableString(row.spotify_id),
			comment: nullableString(row.comment),
			year: (row.year as number | null) ?? null,
			rating: (row.rating as number | null) ?? null,
			listened: row.listened as boolean,
			listened_at: listenedAt,
			created_at: date(row.created_at) ?? '',
		};
	});

	return { artists, albums, convertsLegacyRatings: legacy && albums.some(({ rating }) => rating !== null) };
}

function matchImport(source: ImportedLibrary, existing: DatabaseData) {
	const artists = new Map(existing.artists.map((artist) => [artist.name.toLowerCase(), artist.id]));
	const albumKey = (artistId: EntityId, title: string) => JSON.stringify([artistId, title.toLowerCase()]);
	const albums = new Map(existing.albums.map((album) => [albumKey(album.artist_id, album.title), album.id]));
	const artistMatches = new Map<EntityId, EntityId>();
	const albumMatches = new Map<EntityId, EntityId>();

	for (const artist of source.artists) {
		const target = artists.get(artist.name.toLowerCase());
		if (target !== undefined) artistMatches.set(artist.id, target);
	}
	for (const album of source.albums) {
		const artistId = artistMatches.get(album.artist_id);
		const target = artistId === undefined ? undefined : albums.get(albumKey(artistId, album.title));
		if (target !== undefined) albumMatches.set(album.id, target);
	}
	return { artistMatches, albumMatches };
}

export function previewLibraryImport(source: ImportedLibrary, existing: DatabaseData) {
	const { artistMatches, albumMatches } = matchImport(source, existing);
	const updated = artistMatches.size + albumMatches.size;
	return { added: source.artists.length + source.albums.length - updated, updated };
}

export async function importLibrary(source: ImportedLibrary): Promise<{ added: number; updated: number }> {
	const checkSession = sessionGuard();
	const existing = await getDatabaseData();
	if (!existing) throw new Error('Sign in and load your library before importing.');

	const result = { added: 0, updated: 0 };
	const { artistMatches, albumMatches } = matchImport(source, existing);
	const mappedIds = new Map<EntityId, EntityId>();

	try {
		for (const artist of source.artists) {
			checkSession();
			const { name, cover_url, spotify_id } = artist;
			const payload = { name, cover_url, spotify_id };
			const targetId = artistMatches.get(artist.id);

			if (targetId === undefined) {
				const added = await artistsLibrary.create(payload, artist.created_at || undefined);
				mappedIds.set(artist.id, added.id);
				result.added++;
			} else {
				await artistsLibrary.update(targetId, payload);
				mappedIds.set(artist.id, targetId);
				result.updated++;
			}
		}

		for (const album of source.albums) {
			checkSession();
			const artistId = mappedIds.get(album.artist_id)!;
			const { id: _sourceId, created_at, rating, ...fields } = album;
			const payload = {
				...fields,
				artist_id: artistId,
				rating: rating !== null && source.convertsLegacyRatings ? Math.ceil(rating / 2) : rating,
			};
			const targetId = albumMatches.get(album.id);

			if (targetId === undefined) {
				await albumsLibrary.create(payload, created_at || undefined);
				result.added++;
			} else {
				await albumsLibrary.update(targetId, payload);
				result.updated++;
			}
		}
	} catch (error) {
		let message = 'Please try again.';

		if (error instanceof Error) {
			message = error.message;
		}

		throw new Error(
			`Import stopped. Added ${result.added} records and overwrote ${result.updated} records before the error. You can retry the file. ${message}`,
		);
	}

	return result;
}
