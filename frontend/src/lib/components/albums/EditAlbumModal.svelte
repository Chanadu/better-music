<script lang="ts">
	import { changedOptionalText } from '$lib/scripts/library-edit';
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
	import { albumsLibrary } from '$lib/scripts/database';
	import type { Album, Artist, SpotifyRow as Row, UpdateAlbumRequest } from '$lib/scripts/types';

	let {
		album,
		artist,
		dialog = $bindable(),
		onclose,
		onsave,
	}: {
		album: Album;
		artist: Artist;
		dialog?: HTMLDialogElement;
		onclose?: () => void;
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
	let view = $state<'details' | 'spotify' | 'notes' | 'moved'>('details');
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
	let moved = $state.raw<Album>();
	let startingListenDate = $state('');

	const changes = $derived({
		title: title.trim() !== source?.title.trim() ? title.trim() : undefined,
		cover_url: changedOptionalText(coverUrl, source?.cover_url),
		spotify_id: changedOptionalText(spotifyId, source?.spotify_id),
		year:
			year !== (source?.year?.toString() ?? '') ?
				year ? Number(year)
				:	null
			:	undefined,
		comment: changedOptionalText(comment, source?.comment),
		listened: listened !== source?.listened ? listened : undefined,
		rating: listened && (!source?.listened || rating !== (source.rating ?? null)) ? rating : undefined,
		listened_at:
			listened && (!source?.listened || listenedAt !== dateInputValue(source.listened_at)) ?
				listenedAt || null
			:	undefined,
	});
	const changed = $derived(Object.values(changes).some((value) => value !== undefined));
	const movingBack = $derived(Boolean(source?.listened && !listened));
	const dirty = $derived(
		Boolean(
			source &&
			view !== 'moved' &&
			(marking ?
				rating !== null || comment !== (source.comment ?? '') || listenedAt !== startingListenDate
			:	changed),
		) ||
			(view === 'notes' && noteDraft !== comment),
	);

	$effect(() => {
		if (online.current === false && view === 'spotify') view = 'details';
	});

	const canSave = $derived(
		Boolean(source) && !saving && !refreshing && isLibraryName(title) && (marking || yearValid) && changed,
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
		moved = undefined;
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
		startingListenDate = listenedAt;
		dialog?.showModal();
	}

	function keepNote() {
		comment = noteDraft;
		view = 'details';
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
			const wasMovingBack = movingBack;
			const artistName = artist.name;
			const updated = await onsave(payload);

			if (wasMovingBack && !updated.listened) {
				moved = updated;
				view = 'moved';
				return;
			}

			dialog?.close();
			if (!wasListened && updated.listened) {
				notify({
					kind: 'success',
					title: 'Album marked as listened',
					detail: `${updated.title} · ${artistName}`,
					album: { title: updated.title, coverUrl: updated.cover_url ?? undefined },
				});
			}
		} catch (e) {
			error = formatError(e, 'Failed to save album');
		} finally {
			saving = false;
		}
	}

	async function undoMove() {
		if (!source || !moved || saving) return;
		saving = true;
		error = '';
		try {
			await albumsLibrary.restoreListen(source, moved);
			dialog?.close();
			notify({ kind: 'success', title: 'Listen restored' });
		} catch (e) {
			error = formatError(e, 'Failed to restore listen');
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
	: view === 'moved' ? 'Moved back to queue'
	: marking ? 'Mark as listened'
	: 'Edit album'}
	saveLabel={view === 'spotify' ? 'Use this album'
	: view === 'notes' ? 'Done'
	: view === 'moved' ? 'Done'
	: marking ?
		rating === null ?
			'Save unrated'
		:	'Save listen'
	: movingBack ? 'Move back to queue'
	: 'Save changes'}
	layout={(marking && view === 'details') || view === 'moved' ? 'sheet' : 'workflow'}
	error={view === 'details' || view === 'moved' ? error : ''}
	{saving}
	{dirty}
	busy={refreshing}
	canSave={view === 'spotify' ? Boolean(selected) : view === 'notes' || view === 'moved' || canSave}
	warm={marking && view === 'details'}
	onback={view === 'notes' ? keepNote
	: view === 'spotify' ? () => (view = 'details')
	: undefined}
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
	: view === 'notes' ? keepNote
	: view === 'moved' ? () => dialog?.close()
	: save}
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
	{:else if view === 'moved'}
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p class="text-sm text-(--bm-text-muted)">The album is back in Listen. Its notes were kept.</p>
			<button
				type="button"
				class="library-dialog-button bg-(--bm-secondary) hover:brightness-110"
				disabled={saving}
				onclick={undoMove}
			>
				Undo move
			</button>
		</div>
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
			<ListenedFields bind:listened bind:listenedAt bind:rating showToggle={!marking && !source?.listened} />
			{#if !marking && source?.listened}
				<div class="grid gap-2 border-t border-(--bm-border) pt-3">
					{#if movingBack}
						<p role="status" class="text-sm text-(--bm-text-muted)">
							Saving the move clears the rating and listening date. Your notes stay with the album.
						</p>
						<button
							type="button"
							class="library-dialog-button justify-self-start bg-(--bm-secondary) hover:brightness-110"
							disabled={saving}
							onclick={() => (listened = true)}
						>
							Keep in history
						</button>
					{:else}
						<button
							type="button"
							class="library-dialog-button justify-self-start bg-(--bm-secondary) hover:brightness-110"
							disabled={saving}
							onclick={() => (listened = false)}
						>
							Move back to queue…
						</button>
					{/if}
				</div>
			{/if}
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
