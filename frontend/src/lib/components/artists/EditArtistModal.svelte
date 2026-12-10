<script lang="ts">
	import { isLibraryName } from '$lib/scripts/library-validation';
	import { online } from 'svelte/reactivity/window';
	import ManualArtistForm from '$lib/components/create/ManualArtistForm.svelte';
	import FormModalShell from '$lib/components/create/FormModalShell.svelte';
	import SpotifySearch from '$lib/components/create/SpotifySearch.svelte';
	import SpotifyFormActions from '$lib/components/create/SpotifyFormActions.svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import FormRecordPreview from '$lib/components/create/FormRecordPreview.svelte';
	import { spotifyApi } from '$lib/scripts/api';
	import type { Artist, SpotifyRow as Row, UpdateArtistRequest } from '$lib/scripts/types';

	let {
		artist,
		dialog = $bindable(),
		onupdated,
		onsave,
	}: {
		artist: Artist;
		dialog?: HTMLDialogElement;
		onupdated?: (artist: Artist) => void;
		onsave: (payload: UpdateArtistRequest) => Promise<Artist>;
	} = $props();

	let name = $state('');
	let coverUrl = $state('');
	let spotifyId = $state('');
	let error = $state('');
	let refreshed = $state(false);
	let saving = $state(false);
	let refreshing = $state(false);
	let searching = $state(false);
	let selected = $state<Row | undefined>();
	let source = $state.raw<Artist>();

	const changes = $derived({
		name: name.trim() !== source?.name.trim() ? name.trim() : undefined,
		cover_url: coverUrl.trim() !== (source?.cover_url?.trim() ?? '') ? coverUrl.trim() || null : undefined,
		spotify_id: spotifyId.trim() !== (source?.spotify_id?.trim() ?? '') ? spotifyId.trim() || null : undefined,
	});
	$effect(() => {
		if (online.current === false) searching = false;
	});

	const canSave = $derived(
		Boolean(source) &&
			!saving &&
			!refreshing &&
			isLibraryName(name) &&
			Object.values(changes).some((value) => value !== undefined),
	);

	function formatError(value: unknown, fallback: string) {
		const text = value instanceof Error ? value.message : fallback;
		return text.charAt(0).toUpperCase() + text.slice(1);
	}

	function reset() {
		source = artist;
		name = artist.name;
		coverUrl = artist.cover_url ?? '';
		spotifyId = artist.spotify_id ?? '';
		error = '';
		refreshed = false;
		searching = false;
		selected = undefined;
	}

	export function open() {
		reset();
		dialog?.showModal();
	}

	async function refreshFromSpotify() {
		if (!navigator.onLine || !spotifyId.trim() || refreshing) return;

		refreshing = true;
		error = '';
		refreshed = false;
		try {
			const spotifyArtist = await spotifyApi.getArtist(spotifyId.trim());
			name = spotifyArtist.name;
			coverUrl = spotifyArtist.images?.[0]?.url ?? '';
			refreshed = true;
		} catch (e) {
			error = formatError(e, 'Failed to refresh artist from Spotify');
		} finally {
			refreshing = false;
		}
	}

	async function save() {
		if (!canSave) return;

		saving = true;
		error = '';
		try {
			const updated = await onsave(changes);

			dialog?.close();
			onupdated?.(updated);
		} catch (e) {
			error = formatError(e, 'Failed to save artist');
		} finally {
			saving = false;
		}
	}
</script>

<FormModalShell
	bind:dialog
	title={searching ?
		spotifyId ? 'Change Spotify'
		:	'Search Spotify'
	:	'Edit artist'}
	saveLabel={searching ? 'Use this artist' : 'Save changes'}
	layout={searching ? 'workflow' : 'sheet'}
	error={searching ? '' : error}
	{saving}
	busy={refreshing}
	canSave={searching ? Boolean(selected) : canSave}
	onback={searching ? () => (searching = false) : undefined}
	onsave={searching ?
		() => {
			if (!selected) return;
			name = selected.name;
			coverUrl = selected.imageUrl ?? coverUrl;
			spotifyId = selected.id;
			refreshed = false;
			searching = false;
		}
	:	save}
	onclose={reset}
>
	<div class="grid gap-3.5">
		{#if searching}
			{#if spotifyId}
				<div class="grid gap-2 border-b border-(--bm-border) pb-4">
					<p class="text-sm font-medium text-(--bm-text-muted)">Current link</p>
					<FormRecordPreview title={name} {coverUrl} />
				</div>
			{/if}
			<SpotifySearch type="artist" bind:selected onmanual={() => (searching = false)} />
		{:else}
			{#if spotifyId && coverUrl}
				<div class="flex items-end gap-3">
					<div class="w-16 shrink-0">
						<MediaThumbnail
							variant="artist-preview"
							imageUrl={coverUrl}
							label={name}
							alt={`${name} Spotify artist photo`}
						/>
					</div>
					<ManualArtistForm bind:name />
				</div>
			{:else}
				<ManualArtistForm bind:name />
			{/if}
			<SpotifyFormActions
				linked={Boolean(spotifyId)}
				editing
				{refreshing}
				{refreshed}
				onsearch={() => {
					selected = undefined;
					searching = true;
				}}
				onrefresh={refreshFromSpotify}
			/>
		{/if}
	</div>
</FormModalShell>
