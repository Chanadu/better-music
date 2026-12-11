<script module lang="ts">
	import { writable } from 'svelte/store';

	const selectionVersion = writable(0);
</script>

<script lang="ts">
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import { Button, Spinner } from 'flowbite-svelte';
	import { onMount } from 'svelte';
	import EditAlbumModal from '$lib/components/albums/EditAlbumModal.svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import AlbumActions from '$lib/components/albums/AlbumActions.svelte';
	import CreateFab from '$lib/components/create/CreateFab.svelte';
	import {
		albumsLibrary,
		database,
		getDatabaseData,
		refreshDatabaseData,
		parseEntityId,
	} from '$lib/scripts/database';
	import { albumDetailHref, useReturnUrl, withReturnTo } from '$lib/scripts/navigation';
	import { getCurrentUserId } from '$lib/scripts/auth';
	import type { EntityId } from '$lib/scripts/types';
	import { persistentStorage } from '$lib/scripts/storage';

	let { compact = false, showAdd = false }: { compact?: boolean; showAdd?: boolean } = $props();
	const headingId = $props.id();
	let selectedId = $state<EntityId>();
	const returnUrl = useReturnUrl();
	let storageKey = $state<string | null>();
	let editModal = $state<EditAlbumModal>();
	let editDialog = $state<HTMLDialogElement>();
	let error = $state('');
	let unlistened = $derived($database?.albums.filter((album) => !album.listened) ?? []);
	let album = $derived(unlistened.find((item) => item.id === selectedId));
	let artist = $derived($database?.artists.find((item) => item.id === album?.artist_id));

	function shuffle() {
		const alternatives = unlistened.filter((item) => item.id !== selectedId);
		selectedId = alternatives[Math.floor(Math.random() * alternatives.length)]?.id;
		if (storageKey && selectedId) {
			persistentStorage.set(storageKey, selectedId);
			selectionVersion.update((version) => version + 1);
		}
	}

	function syncSelection() {
		if (storageKey === undefined || !$database || editDialog?.open) return;

		const savedId = storageKey ? parseEntityId(persistentStorage.get(storageKey)) : null;

		if (savedId && unlistened.some((item) => item.id === savedId)) {
			selectedId = savedId;
		} else if (!unlistened.length) {
			if (storageKey && selectedId === savedId) persistentStorage.remove(storageKey);

			selectedId = undefined;
		} else if (!album) {
			shuffle();
		}
	}

	$effect(() => {
		$selectionVersion;
		syncSelection();
	});

	async function load() {
		error = '';
		try {
			if (!(await getDatabaseData())) await refreshDatabaseData();
		} catch {
			error = 'Could not load your albums. Please try again.';
		}
	}

	onMount(() => {
		const userId = getCurrentUserId();
		storageKey = userId ? `bettermusic:next-album:${userId}` : null;
		if (!$database) void load();
	});
</script>

<svelte:window
	onstorage={(event) => {
		if (storageKey && event.key === storageKey) syncSelection();
	}}
/>

<section aria-labelledby={headingId} class="min-w-0">
	<div class={['flex flex-wrap items-center justify-between gap-2', compact ? 'mb-3' : 'mb-4']}>
		<h2 id={headingId} class="text-2xl font-semibold">Next up</h2>
		{#if showAdd}
			<CreateFab type="album" inline />
		{/if}
	</div>

	{#if album}
		<div class="grid gap-3">
			<div class="min-w-0" aria-live="polite" aria-atomic="true">
				<a
					href={withReturnTo(albumDetailHref(album.id, album.artist_id), returnUrl())}
					aria-label={`View ${album.title}`}
					class={[
						'library-nav-focus group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-lg lg:gap-6',
						compact && 'lg:grid-cols-1 lg:gap-3',
					]}
				>
					<div
						class={compact ? 'w-[min(34vw,9rem)] lg:w-full' : (
							'w-[min(40vw,12rem)] lg:w-[clamp(11rem,17vw,16rem)]'
						)}
					>
						<MediaThumbnail variant="card" imageUrl={album.cover_url ?? ''} label={album.title} />
					</div>
					<div class="min-w-0">
						<h3
							class="text-xl leading-tight font-semibold wrap-break-word group-hover:text-(--bm-primary) min-[375px]:text-2xl lg:text-3xl"
						>
							{album.title}
							<RecordSyncBadge entity="album" id={album.id} />
						</h3>
						<p class="mt-1 text-sm wrap-break-word text-(--bm-text-muted)">
							{artist?.name ?? 'Unknown artist'}
						</p>
						{#if album.year}
							<p class="mt-1 text-sm text-(--bm-text-muted)">{album.year}</p>
						{/if}
					</div>
				</a>
			</div>
			<AlbumActions
				{compact}
				canShuffle={unlistened.length > 1}
				canMarkListened={Boolean(artist)}
				spotifyId={album.spotify_id ?? undefined}
				onshuffle={shuffle}
				onlistened={() => editModal?.markListened()}
			/>
		</div>
	{:else if error}
		<div class="space-y-3">
			<p role="alert" class="text-sm text-(--bm-text-muted)">{error}</p>
			<Button color="alternative" onclick={load}>Try again</Button>
		</div>
	{:else if !$database}
		<div role="status" class="flex items-center gap-2 text-sm text-(--bm-text-muted)">
			<Spinner size="4" />
			Loading your next album…
		</div>
	{:else if !unlistened.length}
		<p class="mb-3 text-sm text-(--bm-text-muted)">
			{$database.albums.some(({ listened }) => listened) ?
				'Your queue is all caught up.'
			:	'Add an album to start your queue.'}
		</p>
		{#if !showAdd}
			<CreateFab type="album" inline />
		{/if}
	{/if}
</section>

{#if album && artist}
	<EditAlbumModal
		bind:this={editModal}
		bind:dialog={editDialog}
		{album}
		{artist}
		onclose={syncSelection}
		onsave={(payload) => albumsLibrary.update(album.id, payload)}
	/>
{/if}
