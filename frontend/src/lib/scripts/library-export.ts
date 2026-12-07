import { getDatabaseData } from './database';
import { isAlbumRating } from './library-validation';
import type { DatabaseData, EntityId } from './types';

export const LIBRARY_EXPORT_FORMAT_VERSION = 3 as const;

export type LibraryExportSource = Pick<DatabaseData, 'artists' | 'albums'>;

export type ExportArtist = {
	id: EntityId;
	name: string;
	cover_url: string | null;
	spotify_id: string | null;
	created_at: string;
};

export type ExportAlbum = {
	id: EntityId;
	artist_id: EntityId;
	title: string;
	cover_url: string | null;
	year: number | null;
	spotify_id: string | null;
	listened: boolean;
	rating: number | null;
	comment: string | null;
	listened_at: string | null;
	created_at: string;
};

export type LibraryExportV3 = {
	format_version: typeof LIBRARY_EXPORT_FORMAT_VERSION;
	application: 'better-music';
	exported_at: string;
	library: {
		artists: ExportArtist[];
		albums: ExportAlbum[];
	};
};

export function buildLibraryExport(source: LibraryExportSource, exportedAt = new Date()): LibraryExportV3 {
	if (source.albums.some(({ rating }) => rating != null && (!isAlbumRating(rating) || rating > 5))) {
		throw new Error('Some ratings are outside the five-star scale. Finish the ratings migration before exporting.');
	}

	const artists = [...source.artists]
		.sort((first, second) => String(first.id).localeCompare(String(second.id), undefined, { numeric: true }))
		.map((artist): ExportArtist => ({
			id: artist.id,
			name: artist.name,
			cover_url: artist.cover_url ?? null,
			spotify_id: artist.spotify_id ?? null,
			created_at: artist.created_at,
		}));
	const albums = [...source.albums]
		.sort((first, second) => String(first.id).localeCompare(String(second.id), undefined, { numeric: true }))
		.map((album): ExportAlbum => ({
			id: album.id,
			artist_id: album.artist_id,
			title: album.title,
			cover_url: album.cover_url ?? null,
			year: album.year ?? null,
			spotify_id: album.spotify_id ?? null,
			listened: album.listened,
			rating: album.rating ?? null,
			comment: album.comment ?? null,
			listened_at: album.listened_at ?? null,
			created_at: album.created_at,
		}));

	return {
		format_version: LIBRARY_EXPORT_FORMAT_VERSION,
		application: 'better-music',
		exported_at: exportedAt.toISOString(),
		library: { artists, albums },
	};
}

function exportFile(source: LibraryExportSource): File {
	const exportedAt = new Date();
	const exportData = buildLibraryExport(source, exportedAt);
	const filename = `better-music-library-${exportedAt.toISOString().slice(0, 10)}.json`;
	return new File([`${JSON.stringify(exportData, null, 2)}\n`], filename, { type: 'application/json' });
}

export function shareLibraryExport(source: LibraryExportSource): Promise<string> | undefined {
	if (!navigator.share || !navigator.canShare) return;
	const file = exportFile(source);
	const data = { files: [file] };
	if (navigator.canShare(data)) return navigator.share(data).then(() => file.name);
}

export async function downloadLibraryExport(): Promise<string> {
	const source = await getDatabaseData();
	if (!source) throw new Error('Load your local library before exporting.');

	const file = exportFile(source);
	const url = URL.createObjectURL(file);
	const link = document.createElement('a');

	link.href = url;
	link.download = file.name;
	link.hidden = true;
	document.body.append(link);

	try {
		link.click();
	} finally {
		link.remove();
		// Give mobile browsers time to hand the file to their download UI.
		setTimeout(() => URL.revokeObjectURL(url), 60_000);
	}

	return file.name;
}
