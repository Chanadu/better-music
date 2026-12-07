<script lang="ts">
	import { database } from '$lib/scripts/database';
	import { untrack } from 'svelte';
	import SortControls from '$lib/components/common/SortControls.svelte';
	import { useSortPreference } from '$lib/scripts/sort-preferences.svelte';
	import SearchBar from '../common/SearchBar.svelte';
	import AlbumGrid from './AlbumGrid.svelte';
	import { historyColumns } from './album-history-sort';
	import LibraryPageHeader from '../common/LibraryPageHeader.svelte';
	import CreateFab from '../create/CreateFab.svelte';

	let {
		mode,
		query = $bindable(''),
		showCreate = true,
	}: { mode: 'listened' | 'unlistened'; query?: string; showCreate?: boolean } = $props();

	const queueOptions = [
		{ label: 'Album', value: 'album' },
		{ label: 'Artist', value: 'artist' },
		{ label: 'Added', value: 'added' },
	] as const;
	const initialMode = untrack(() => mode);

	let listened = $derived(mode === 'listened');
	let allItems = $derived.by(() => {
		if (!$database) return [];

		const artists = new Map($database.artists.map((artist) => [artist.id, artist.name]));
		return $database.albums
			.filter((album) => album.listened === (mode === 'listened'))
			.map((album) => ({ album, artist: artists.get(album.artist_id) }));
	});

	let sorting = useSortPreference(
		() => `bettermusic:sort:${mode === 'listened' ? 'albums' : 'listen'}`,
		(initialMode === 'listened' ? historyColumns : queueOptions).map((option) => option.value),
		{ sort: initialMode === 'listened' ? 'listened' : 'added', reversed: false },
	);
</script>

{#if listened}
	<div class="@container mx-auto max-w-6xl bg-(--bm-canvas) py-4 text-(--bm-text) lg:py-6">
		<LibraryPageHeader
			title="Albums"
			itemName="album"
			columns={historyColumns}
			bind:query
			bind:sort={sorting.sort}
			bind:reversed={sorting.reversed}
		>
			{#snippet actions()}
				{#if showCreate}<CreateFab type="album" inline />{/if}
			{/snippet}
		</LibraryPageHeader>
		<AlbumGrid {mode} {allItems} bind:query bind:sort={sorting.sort} bind:reversed={sorting.reversed} />
	</div>
{:else}
	<div class="navbar gap-2">
		<SearchBar placeholder="album name..." bind:value={query} />

		<div class="pt-3">
			<SortControls
				options={queueOptions}
				bind:sort={sorting.sort}
				bind:reversed={sorting.reversed}
				name="album-sort-unlistened"
			/>
		</div>
	</div>

	<AlbumGrid {mode} {allItems} {query} sort={sorting.sort} reversed={sorting.reversed} />
	{#if showCreate}<CreateFab type="album" />{/if}
{/if}
