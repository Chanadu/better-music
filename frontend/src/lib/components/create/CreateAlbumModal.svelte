<script lang="ts">
	import { getLibraryNotice } from '$lib/scripts/library-notice';
	import { isLibraryName } from '$lib/scripts/library-validation';
	import { online } from 'svelte/reactivity/window';
	import ListenedFields from './ListenedFields.svelte';
	import ManualAlbumForm from './ManualAlbumForm.svelte';
	import ManualArtistForm from './ManualArtistForm.svelte';
	import ListeningNotesField from './ListeningNotesField.svelte';
	import FormModalShell from './FormModalShell.svelte';
	import SpotifySearch from './SpotifySearch.svelte';
	import SpotifyFormActions from './SpotifyFormActions.svelte';
	import FormRecordPreview from './FormRecordPreview.svelte';
	import { spotifyApi } from '$lib/scripts/api';
	import { albumsLibrary, artistsLibrary, database, getDatabaseData, parseEntityId } from '$lib/scripts/database';
	import { markAlbumAsNew, markArtistAsNew } from '$lib/scripts/newly-added';
	import type { EntityId, SpotifyArtistCredit, SpotifyRow as Row } from '$lib/scripts/types';

	let {
		dialog = $bindable(),
		initialArtistId,
	}: {
		dialog?: HTMLDialogElement;
		initialArtistId?: EntityId;
	} = $props();

	const notify = getLibraryNotice();
	let view = $state<'album' | 'spotify' | 'artist'>('album');
	let artistName = $state('');
	let linked = $state<Row>();
	let linkedCredit = $state<SpotifyArtistCredit>();
	let name = $state('');
	let selected = $state<Row | undefined>();
	let selectedSpotifyArtistId = $state('');
	let error = $state('');
	let saving = $state(false);
	let artistId = $state('');
	let year = $state('');
	let comment = $state('');
	let listened = $state(false);
	let listenedAt = $state('');
	let rating = $state<number | null>(null);

	let yearValid = $state(true);

	$effect(() => {
		if (online.current === false && view === 'spotify') view = 'album';
	});

	const artists = $derived($database?.artists ?? []);
	const dirty = $derived(
		Boolean(name || year || comment || linked || artistName || listened || artistId !== (initialArtistId ?? '')),
	);
	const canSaveAlbum = $derived(!saving && isLibraryName(name) && Boolean(linkedCredit || artistId) && yearValid);
	const activeView = $derived.by(() => {
		switch (view) {
			case 'spotify':
				return {
					title: 'Search Spotify',
					saveLabel: 'Use this album',
					canSave: Boolean(selected && selectedSpotifyArtistId),
					onsave: useSpotifySelection,
				};
			case 'artist':
				return {
					title: 'Create artist',
					saveLabel: 'Create artist',
					canSave: !saving && isLibraryName(artistName),
					onsave: addArtist,
				};
			case 'album':
				return { title: 'Add album', saveLabel: 'Add album', canSave: canSaveAlbum, onsave: save };
		}
	});

	$effect(() => {
		if (initialArtistId && !artistId) artistId = initialArtistId.toString();
	});

	$effect(() => {
		if (!$database)
			void getDatabaseData().catch((value) => {
				error = formatError(value, 'Failed to load library');
			});
	});

	function formatError(value: unknown, fallback: string) {
		const text = value instanceof Error ? value.message : fallback;
		return text.charAt(0).toUpperCase() + text.slice(1);
	}

	function reset() {
		view = 'album';
		artistName = '';
		linked = undefined;
		linkedCredit = undefined;
		name = '';
		selected = undefined;
		selectedSpotifyArtistId = '';
		error = '';
		artistId = initialArtistId?.toString() ?? '';
		year = '';
		comment = '';
		listened = false;
		listenedAt = '';
		rating = null;
	}

	function backToAlbum() {
		view = 'album';
		error = '';
	}

	function useSpotifySelection() {
		const credit = selected?.artists?.find((artist) => artist.id === selectedSpotifyArtistId);
		if (!selected || !credit) return;
		linked = selected;
		linkedCredit = credit;
		name = selected.name;
		year = selected.releaseYear ?? '';
		view = 'album';
	}

	async function findOrCreateArtist(credit: SpotifyArtistCredit) {
		const existing = artists.find(
			(artist) =>
				artist.spotify_id === credit.id ||
				artist.name.trim().toLowerCase() === credit.name.trim().toLowerCase(),
		);
		if (existing) return existing;

		let cover_url: string | undefined;
		try {
			if (navigator.onLine)
				cover_url = (await spotifyApi.searchArtists(credit.name, 10))?.find((artist) => artist.id === credit.id)
					?.images?.[0]?.url;
		} catch {}

		const created = await artistsLibrary.create({
			name: credit.name,
			spotify_id: credit.id,
			cover_url,
		});
		markArtistAsNew(created.id);
		return created;
	}

	async function addArtist() {
		if (saving || !isLibraryName(artistName)) return;
		saving = true;
		error = '';
		try {
			const name = artistName.trim();
			const existing = artists.find((artist) => artist.name.toLowerCase() === name.toLowerCase());
			const artist = existing ?? (await artistsLibrary.create({ name }));
			if (!existing) {
				markArtistAsNew(artist.id);
				notify({ kind: 'success', title: 'Artist added', detail: artist.name });
			}
			artistId = artist.id;
			artistName = '';
			view = 'album';
		} catch (value) {
			error = formatError(value, 'Failed to save artist');
		} finally {
			saving = false;
		}
	}

	async function save() {
		if (!canSaveAlbum) return;

		saving = true;
		error = '';

		try {
			if (linked) {
				const library = await getDatabaseData();
				if (library?.albums.some((album) => album.spotify_id === linked?.id)) {
					throw new Error('Album has already been added');
				}
			}

			const chosenArtist = linkedCredit ? await findOrCreateArtist(linkedCredit) : undefined;
			const id = chosenArtist?.id ?? parseEntityId(artistId);
			if (id === null) throw new Error('Select an artist');
			const album = await albumsLibrary.create({
				artist_id: id,
				title: name.trim(),
				spotify_id: linked?.id,
				cover_url: linked?.imageUrl,
				year: year ? Number(year) : undefined,
				listened,
				rating: listened ? (rating ?? undefined) : undefined,
				comment: comment.trim() || undefined,
				listened_at: listened ? listenedAt || undefined : undefined,
			});
			markAlbumAsNew(album.id);
			dialog?.close();
			notify({
				kind: 'success',
				title: album.listened ? 'Added to listening history' : 'Added to queue',
				detail: album.title,
				album: { title: album.title, coverUrl: album.cover_url ?? undefined },
			});
		} catch (e) {
			console.error('Failed to save album', e);
			error = formatError(e, 'Failed to save album');
		} finally {
			saving = false;
		}
	}
</script>

<FormModalShell
	bind:dialog
	{...activeView}
	layout="workflow"
	error={view === 'spotify' ? '' : error}
	{saving}
	{dirty}
	onback={view === 'album' ? undefined : backToAlbum}
	onclose={reset}
>
	{#if view === 'spotify'}
		<SpotifySearch
			type="album"
			bind:selected
			bind:selectedArtistId={selectedSpotifyArtistId}
			onmanual={() => (view = 'album')}
		/>
	{:else if view === 'artist'}
		<ManualArtistForm bind:name={artistName} />
	{:else}
		<div class="grid gap-3.5">
			{#if linked}
				<FormRecordPreview title={linked.name} artist={linkedCredit?.name} coverUrl={linked.imageUrl} />
			{/if}
			<SpotifyFormActions
				linked={Boolean(linked)}
				onclear={() => {
					linked = undefined;
					linkedCredit = undefined;
				}}
				onsearch={() => {
					selected = linked;
					selectedSpotifyArtistId = linkedCredit?.id ?? '';
					view = 'spotify';
				}}
			/>
			<ManualAlbumForm
				{artists}
				bind:artistId
				bind:name
				bind:year
				bind:yearValid
				lockedArtist={linkedCredit?.name}
				onaddartist={() => {
					artistName = '';
					error = '';
					view = 'artist';
				}}
			/>
			<ListeningNotesField bind:value={comment} />
			<ListenedFields bind:listened bind:listenedAt bind:rating />
		</div>
	{/if}
</FormModalShell>
