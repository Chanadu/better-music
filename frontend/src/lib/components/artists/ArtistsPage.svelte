<script lang="ts">
	import SortControls from '$lib/components/common/SortControls.svelte';
	import SearchBar from '$lib/components/common/SearchBar.svelte';
	import ArtistListItem from '$lib/components/artists/ArtistListItem.svelte';
	import CreateFab from '$lib/components/create/CreateFab.svelte';
	import { createLibrarySearch } from '$lib/scripts/library-search';
	import { database } from '$lib/scripts/database';
	import { useSortPreference } from '$lib/scripts/sort-preferences.svelte';

	let { query = $bindable(''), showCreate = true }: { query?: string; showCreate?: boolean } = $props();
	const options = [
		{ label: 'Rating', value: 'rating' },
		{ label: 'Name', value: 'name' },
		{ label: 'Added', value: 'added' },
	] as const;
	let sorting = useSortPreference(
		() => 'bettermusic:sort:artists',
		options.map((option) => option.value),
		{ sort: 'rating', reversed: false },
	);

	function averageRating(ratings: number[]) {
		if (ratings.length === 0) return null;
		return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
	}

	const artistStats = $derived.by(() => {
		const byArtist = new Map<string, { albumCount: number; ratings: number[] }>();
		for (const album of $database?.albums ?? []) {
			let stats = byArtist.get(album.artist_id);
			if (!stats) {
				stats = { albumCount: 0, ratings: [] };
				byArtist.set(album.artist_id, stats);
			}
			stats.albumCount++;
			if (typeof album.rating === 'number') stats.ratings.push(album.rating);
		}

		return ($database?.artists ?? []).map((artist) => {
			const stats = byArtist.get(artist.id);
			return {
				artist,
				albumCount: stats?.albumCount ?? 0,
				averageRating: averageRating(stats?.ratings ?? []),
			};
		});
	});
	const searchArtists = $derived(createLibrarySearch(artistStats, ['artist.name']));

	let items = $derived.by(() => {
		const result = searchArtists(query);
		if (query.trim()) return result;

		const direction = sorting.reversed ? -1 : 1;

		return result.sort((a, b) => {
			if (sorting.sort === 'name') {
				return direction * a.artist.name.localeCompare(b.artist.name);
			}

			if (sorting.sort === 'added') {
				return direction * (new Date(b.artist.created_at).getTime() - new Date(a.artist.created_at).getTime());
			}

			return direction * ((b.averageRating ?? -1) - (a.averageRating ?? -1));
		});
	});
</script>

<div class="navbar gap-2">
	<SearchBar placeholder="artist name..." bind:value={query} />

	<div class="pt-3">
		<SortControls {options} bind:sort={sorting.sort} bind:reversed={sorting.reversed} name="artist-sort" />
	</div>
</div>

<div class="divider mt-2 mb-0"></div>

{#if !$database}
	<div class="text-base-content/60 mt-4 px-2">Loading artists...</div>
{:else if items.length === 0}
	<div class="text-base-content/60 mt-4 px-2">
		{query.trim() ? 'No artists match your search.' : 'No artists yet.'}
	</div>
{:else}
	<ul class="list bg-base-200 rounded-box mt-4 shadow-md">
		{#each items as item}
			<ArtistListItem {...item} />
		{/each}
	</ul>
{/if}

{#if showCreate}<CreateFab type="artist" />{/if}
