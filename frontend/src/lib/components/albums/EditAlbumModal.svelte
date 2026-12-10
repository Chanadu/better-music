<script lang="ts">
	import { isLibraryName } from '$lib/scripts/library-validation';
	import { getLibraryNotice } from '$lib/scripts/library-notice';
	import { online } from 'svelte/reactivity/window';
	import { tick } from 'svelte';
	import { ChevronRight } from '@lucide/svelte';
	import SpotifyFormActions from '$lib/components/create/SpotifyFormActions.svelte';
	import FormRecordPreview from '$lib/components/create/FormRecordPreview.svelte';
	import ListeningNotesField from '$lib/components/create/ListeningNotesField.svelte';
	import ListenedFields from '$lib/components/create/ListenedFields.svelte';
	import ManualAlbumForm from '$lib/components/create/ManualAlbumForm.svelte';
	import FormModalShell from '$lib/components/create/FormModalShell.svelte';
	import SpotifySearch from '$lib/components/create/SpotifySearch.svelte';
	import { spotifyApi } from '$lib/scripts/api';
	import type { Album, Artist, SpotifyRow as Row, UpdateAlbumRequest } from '$lib/scripts/types';

	let {
		album,
		artist,
		dialog = $bindable(),
		onclose,
		onupdated,
		onsave,
	}: {
		album: Album;
		artist: Artist;
		dialog?: HTMLDialogElement;
		onclose?: () => void;
		onupdated?: (album: Album) => void;
		onsave: (payload: UpdateAlbumRequest) => Promise<Album>;
	} = $props();
	const notify = getLibraryNotice();

	let title = $state('');
	let coverUrl = $state('');
	let spotifyId = $state('');
	let year = $state('');
	let comment = $state('');
	let listened = $state(false);
	let listenedAt = $state('');
	let rating = $state<number | null>(null);
	let error = $state('');
	let refreshed = $state(false);
	let saving = $state(false);
	let refreshing = $state(false);
	let view = $state<'details' | 'spotify' | 'notes'>('details');
	let marking = $state(false);
	let noteDraft = $state('');
	let selected = $state<Row | undefined>();

	function dateInputValue(value?: string | null) {
		if (!value) return '';
		const match = value.match(/^\d{4}-\d{2}-\d{2}/);
		return match?.[0] ?? '';
	}

	let yearValid = $state(true);
	let source = $state.raw<Album>();

	const changes = $derived({
		title: title.trim() !== source?.title.trim() ? title.trim() : undefined,
		cover_url: coverUrl.trim() !== (source?.cover_url?.trim() ?? '') ? coverUrl.trim() || null : undefined,
		spotify_id: spotifyId.trim() !== (source?.spotify_id?.trim() ?? '') ? spotifyId.trim() || null : undefined,
		year:
			year !== (source?.year?.toString() ?? '') ?
				year ? Number(year)
				:	null
			:	undefined,
		comment: comment.trim() !== (source?.comment?.trim() ?? '') ? comment.trim() || null : undefined,
		listened: listened !== source?.listened ? listened : undefined,
		rating: listened && (!source?.listened || rating !== (source.rating ?? null)) ? rating : undefined,
		listened_at:
			listened && (!source?.listened || listenedAt !== dateInputValue(source.listened_at)) ?
				listenedAt || null
			:	undefined,
	});
	$effect(() => {
		if (online.current === false && view === 'spotify') view = 'details';
	});

	const canSave = $derived(
		Boolean(source) &&
			!saving &&
			!refreshing &&
			isLibraryName(title) &&
			(marking || yearValid) &&
			Object.values(changes).some((value) => value !== undefined),
	);

	function loadAlbum(current: Album | null | undefined) {
		if (!current) return;
		title = current.title;
		coverUrl = current.cover_url ?? '';
		spotifyId = current.spotify_id ?? '';
		year = current.year?.toString() ?? '';
		comment = current.comment ?? '';
		listened = current.listened;
		listenedAt = dateInputValue(current.listened_at);
		rating = current.rating ?? null;
	}

	function formatError(value: unknown, fallback: string) {
		const text = value instanceof Error ? value.message : fallback;
		return text.charAt(0).toUpperCase() + text.slice(1);
	}

	function reset() {
		source = album;
		loadAlbum(album);
		error = '';
		refreshed = false;
		view = 'details';
		marking = false;
		selected = undefined;
	}

	export async function open() {
		reset();
		await tick();
		if (!dialog?.open) dialog?.showModal();
	}

	export function markListened() {
		reset();
		marking = true;
		listened = true;
		const date = new Date();
		listenedAt = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
		dialog?.showModal();
	}

	async function refreshFromSpotify() {
		if (!navigator.onLine || !spotifyId.trim() || refreshing) return;

		refreshing = true;
		error = '';
		refreshed = false;
		try {
			const spotifyAlbum = await spotifyApi.getAlbum(spotifyId.trim());
			title = spotifyAlbum.name;
			coverUrl = spotifyAlbum.images?.[0]?.url ?? '';
			year = spotifyAlbum.release_date.split('-')[0];
			refreshed = true;
		} catch (e) {
			error = formatError(e, 'Failed to refresh album from Spotify');
		} finally {
			refreshing = false;
		}
	}

	async function save() {
		if (!canSave) return;

		saving = true;
		error = '';
		try {
			const payload: UpdateAlbumRequest = { artist_id: album.artist_id, ...changes };

			const wasListened = album.listened;
			const artistName = artist.name;
			const updated = await onsave(payload);

			dialog?.close();
			if (!wasListened && updated.listened) {
				notify({
					kind: 'success',
					title: 'Album marked as listened',
					detail: `${updated.title} · ${artistName}`,
					album: { title: updated.title, coverUrl: updated.cover_url ?? undefined },
				});
			}
			onupdated?.(updated);
		} catch (e) {
			error = formatError(e, 'Failed to save album');
		} finally {
			saving = false;
		}
	}
</script>

<FormModalShell
	bind:dialog
	title={view === 'spotify' ?
		spotifyId ? 'Change Spotify'
		:	'Search Spotify'
	: view === 'notes' ? 'Notes'
	: marking ? 'Mark as listened'
	: 'Edit album'}
	saveLabel={view === 'spotify' ? 'Use this album'
	: view === 'notes' ? 'Done'
	: marking ?
		rating === null ?
			'Save unrated'
		:	'Save listen'
	:	'Save changes'}
	layout={marking && view === 'details' ? 'sheet' : 'workflow'}
	error={view === 'details' ? error : ''}
	{saving}
	busy={refreshing}
	canSave={view === 'spotify' ? Boolean(selected) : view === 'notes' || canSave}
	warm={marking && view === 'details'}
	onback={view === 'details' ? undefined : () => (view = 'details')}
	onsave={view === 'spotify' ?
		() => {
			if (!selected) return;
			title = selected.name;
			spotifyId = selected.id;
			coverUrl = selected.imageUrl ?? coverUrl;
			year = selected.releaseYear || year;
			refreshed = false;
			view = 'details';
		}
	: view === 'notes' ?
		() => {
			comment = noteDraft;
			view = 'details';
		}
	:	save}
	onclose={() => {
		reset();
		onclose?.();
	}}
>
	{#if view === 'spotify'}
		<div class="grid gap-4">
			{#if spotifyId}
				<div class="grid gap-2 border-b border-(--bm-border) pb-4">
					<p class="text-sm font-medium text-(--bm-text-muted)">Current link</p>
					<FormRecordPreview {title} artist={artist.name} {coverUrl} />
				</div>
			{/if}
			<SpotifySearch type="album" bind:selected showArtistPicker={false} onmanual={() => (view = 'details')} />
		</div>
	{:else if view === 'notes'}
		<ListeningNotesField bind:value={noteDraft} expanded />
	{:else}
		<div class="grid gap-3.5">
			<FormRecordPreview title={album.title} artist={artist.name} {coverUrl} />
			{#if !marking}
				<SpotifyFormActions
					linked={Boolean(spotifyId)}
					editing
					{refreshing}
					{refreshed}
					onsearch={() => {
						selected = undefined;
						view = 'spotify';
					}}
					onrefresh={refreshFromSpotify}
				/>
				<ManualAlbumForm
					artists={[artist]}
					lockedArtist={artist.name}
					bind:name={title}
					bind:year
					bind:yearValid
				/>
			{/if}
			<ListenedFields bind:listened bind:listenedAt bind:rating showToggle={!marking} />
			{#if marking}
				<button
					type="button"
					class="library-menu-item justify-between bg-(--bm-secondary)"
					onclick={() => {
						noteDraft = comment;
						view = 'notes';
					}}
				>
					<span class="truncate">{comment.trim() || 'Add note'}</span>
					<ChevronRight size={17} class="shrink-0" aria-hidden="true" />
				</button>
			{:else}
				<ListeningNotesField bind:value={comment} />
			{/if}
		</div>
	{/if}
</FormModalShell>
