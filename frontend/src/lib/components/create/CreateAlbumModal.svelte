<script lang="ts">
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
	import type { Album, Artist, EntityId, SpotifyArtistCredit, SpotifyRow as Row } from '$lib/scripts/types';

	let {
		dialog = $bindable(),
		onclose,
		initialArtistId,
	}: {
		dialog?: HTMLDialogElement;
		onclose?: () => void;
		initialArtistId?: EntityId;
	} = $props();

	let searching = $state(false);
	let addingArtist = $state(false);
	let artistName = $state('');
	let linked = $state<Row>();
	let linkedCredit = $state<SpotifyArtistCredit>();
	let name = $state('');
	let selected = $state<Row | undefined>();
	let selectedSpotifyArtistId = $state('');
	let error = $state('');
	let saving = $state(false);
	let artists = $state<Artist[]>([]);
	let albums = $state<Album[]>([]);
	let artistId = $state('');
	let year = $state('');
	let comment = $state('');
	let listened = $state(false);
	let listenedAt = $state('');
	let rating = $state<number | null>(null);

	let yearValid = $state(true);

	$effect(() => {
		if (online.current === false) searching = false;
	});

	let canSave = $derived(!saving && isLibraryName(name) && Boolean(linkedCredit || artistId) && yearValid);

	$effect(() => {
		if (initialArtistId && !artistId) artistId = initialArtistId.toString();
	});

	$effect(() => {
		if ($database) {
			artists = $database.artists;
			albums = $database.albums;
		} else void loadDatabaseData();
	});

	async function loadDatabaseData() {
		try {
			const data = (await getDatabaseData()) ?? { artists: [], albums: [], loadedAt: 0 };
			artists = data.artists;
			albums = data.albums;
		} catch (e) {
			error = formatError(e, 'Failed to load library');
		}
	}

	function formatError(value: unknown, fallback: string) {
		const text = value instanceof Error ? value.message : fallback;
		return text.charAt(0).toUpperCase() + text.slice(1);
	}

	function reset() {
		searching = false;
		addingArtist = false;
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
		artists = [...artists, created];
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
				if (!artists.some(({ id }) => id === artist.id)) artists = [...artists, artist];
			}
			artistId = artist.id;
			addingArtist = false;
		} catch (value) {
			error = formatError(value, 'Failed to save artist');
		} finally {
			saving = false;
		}
	}

	async function save() {
		if (!canSave) return;

		saving = true;
		error = '';

		try {
			if (linked) {
				albums = (await getDatabaseData())?.albums ?? [];
				if (albums.some((album) => album.spotify_id === linked?.id)) {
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
	title={searching ? 'Search Spotify'
	: addingArtist ? 'Create artist'
	: 'Add album'}
	saveLabel={searching ? 'Use this album'
	: addingArtist ? 'Create artist'
	: 'Add album'}
	layout="workflow"
	error={searching ? '' : error}
	{saving}
	canSave={searching ? Boolean(selected && selectedSpotifyArtistId)
	: addingArtist ? !saving && isLibraryName(artistName)
	: canSave}
	onback={searching || addingArtist ?
		() => {
			searching = false;
			addingArtist = false;
			error = '';
		}
	:	undefined}
	onsave={searching ?
		() => {
			const credit = selected?.artists?.find((artist) => artist.id === selectedSpotifyArtistId);
			if (!selected || !credit) return;
			linked = selected;
			linkedCredit = credit;
			name = selected.name;
			year = selected.releaseYear ?? '';
			searching = false;
		}
	: addingArtist ? addArtist
	: save}
	onclose={() => {
		reset();
		onclose?.();
	}}
>
	{#if searching}
		<SpotifySearch
			type="album"
			bind:selected
			bind:selectedArtistId={selectedSpotifyArtistId}
			onmanual={() => (searching = false)}
		/>
	{:else if addingArtist}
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
					searching = true;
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
					addingArtist = true;
				}}
			/>
			<ListeningNotesField bind:value={comment} />
			<ListenedFields bind:listened bind:listenedAt bind:rating />
		</div>
	{/if}
</FormModalShell>
