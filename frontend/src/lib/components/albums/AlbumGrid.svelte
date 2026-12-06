<script lang="ts">
	import { LibraryBig, SearchX } from '@lucide/svelte';
	import type { PodiumAlbum } from '$lib/scripts/album-podium.svelte';
	import { createLibrarySearch } from '$lib/scripts/library-search';
	import { database } from '$lib/scripts/database';
	import CreateFab from '../create/CreateFab.svelte';
	import AlbumCard from './AlbumCard.svelte';
	import AlbumHistory from './AlbumHistory.svelte';
	import type { HistorySort } from './album-history-sort';

	let {
		mode,
		allItems,
		query = $bindable(''),
		sort = $bindable('added'),
		reversed = $bindable(false),
	}: {
		mode: 'listened' | 'unlistened';
		allItems: PodiumAlbum[];
		query?: string;
		sort?: HistorySort | 'added';
		reversed?: boolean;
	} = $props();

	let search = $derived(query.trim());
	const searchAlbums = $derived(createLibrarySearch(allItems, ['album.title', 'artist']));

	let items = $derived.by(() => {
		const result = searchAlbums(search);
		if (search) return result;

		const direction = reversed ? -1 : 1;

		return result.sort((a, b) => {
			if (sort === 'artist') {
				return direction * (a.artist ?? '').localeCompare(b.artist ?? '');
			}

			if (sort === 'listened' || sort === 'rating') {
				const first = sort === 'rating' ? (a.album.rating ?? NaN) : Date.parse(a.album.listened_at ?? '');

				const second = sort === 'rating' ? (b.album.rating ?? NaN) : Date.parse(b.album.listened_at ?? '');

				if (!Number.isFinite(first)) return Number.isFinite(second) ? 1 : 0;
				if (!Number.isFinite(second)) return -1;

				return direction * (second - first);
			}

			if (sort === 'added') {
				return direction * (Date.parse(b.album.created_at) - Date.parse(a.album.created_at));
			}

			return direction * a.album.title.localeCompare(b.album.title);
		});
	});
</script>

{#if mode === 'unlistened'}
	<div class="divider mt-2 mb-0"></div>
{/if}

{#if $database && mode === 'listened'}
	<AlbumHistory {items} {allItems} bind:sort bind:reversed />
{/if}

{#if $database && !items.length && mode === 'listened'}
	<div class="mx-auto grid max-w-sm justify-items-center gap-3 px-4 py-16 text-center" aria-live="polite">
		{#if search}
			<SearchX size={42} class="text-(--bm-accent)" aria-hidden="true" />
			<h2 class="text-xl font-semibold">No albums found</h2>
			<p class="text-sm wrap-anywhere text-(--bm-text-muted)">No albums match “{search}”.</p>
			<button
				type="button"
				onclick={() => (query = '')}
				class="min-h-11 cursor-pointer rounded-lg px-4 text-sm font-semibold text-(--bm-primary) hover:bg-(--bm-secondary) focus-visible:outline-2 focus-visible:outline-(--bm-accent)"
			>
				Clear search
			</button>
		{:else}
			<LibraryBig size={42} class="text-(--bm-accent)" aria-hidden="true" />
			<h2 class="text-xl font-semibold">No listened albums yet</h2>
			<p class="text-sm text-(--bm-text-muted)">Add an album you’ve listened to to start your history.</p>
			<div class="@min-[44rem]:hidden"><CreateFab type="album" inline /></div>
		{/if}
	</div>
{:else if !$database}
	<p class={mode === 'listened' ? 'py-6 text-sm text-(--bm-text-muted)' : 'text-base-content/60 mt-4 px-2'}>
		Loading albums…
	</p>
{:else if !items.length}
	<p class="text-base-content/60 mt-4 px-2">
		{search ? 'No unlistened albums match your search.' : 'No unlistened albums yet.'}
	</p>
{:else if mode === 'unlistened'}
	<div class="mt-4 grid grid-cols-3 gap-3 pb-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
		{#each items as { album, artist } (album.id)}
			<AlbumCard {album} subtitle={artist ?? 'Unknown Artist'} compact />
		{/each}
	</div>
{/if}
