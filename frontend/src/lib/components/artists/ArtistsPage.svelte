<script lang="ts">
	import { artistRowLayout } from '$lib/components/artists/ArtistListItem.svelte';
	import ArtistList from '$lib/components/artists/ArtistList.svelte';
	import LibraryPageHeader from '$lib/components/common/LibraryPageHeader.svelte';
	import LibrarySortRow from '$lib/components/common/LibrarySortRow.svelte';
	import CreateFab from '$lib/components/create/CreateFab.svelte';
	import { createLibrarySearch } from '$lib/scripts/library-search';
	import { database } from '$lib/scripts/database';
	import { useSortPreference } from '$lib/scripts/sort-preferences.svelte';

	let { query = $bindable(''), showCreate = true }: { query?: string; showCreate?: boolean } = $props();
	const columns = [
		{ label: 'Artist', value: 'name', ascending: true },
		{ label: 'Rating', value: 'rating', ascending: false },
		{ label: 'Added', value: 'added', ascending: false },
	] as const;
	let sorting = useSortPreference(
		() => 'bettermusic:sort:artists',
		columns.map((column) => column.value),
		{ sort: 'rating', reversed: false },
	);

	type AlbumStats = { count: number; ratingCount: number; ratingTotal: number };

	const artistStats = $derived.by(() => {
		const byArtist = new Map<string, AlbumStats>();
		for (const album of $database?.albums ?? []) {
			const stats = byArtist.get(album.artist_id) ?? { count: 0, ratingCount: 0, ratingTotal: 0 };

			stats.count++;

			if (typeof album.rating === 'number') {
				stats.ratingCount++;
				stats.ratingTotal += album.rating;
			}

			byArtist.set(album.artist_id, stats);
		}

		return ($database?.artists ?? []).map((artist) => {
			const stats = byArtist.get(artist.id);
			return {
				artist,
				albumCount: stats?.count ?? 0,
				averageRating: stats?.ratingCount ? stats.ratingTotal / stats.ratingCount : null,
			};
		});
	});

	const searchArtists = $derived(createLibrarySearch(artistStats, ['artist.name']));
	const search = $derived(query.trim());

	const items = $derived.by(() => {
		const matches = searchArtists(search);
		if (search) return matches;

		const sort = sorting.sort;
		const direction = sorting.reversed ? -1 : 1;
		return matches.sort((a, b) => {
			switch (sort) {
				case 'name':
					return direction * a.artist.name.localeCompare(b.artist.name);
				case 'added':
					return direction * (Date.parse(b.artist.created_at) - Date.parse(a.artist.created_at));
				case 'rating':
					return direction * ((b.averageRating ?? -1) - (a.averageRating ?? -1));
			}
		});
	});
</script>

<div class="@container mx-auto max-w-6xl bg-(--bm-canvas) py-4 text-(--bm-text) lg:py-6">
	<LibraryPageHeader
		title="Artists"
		itemName="artist"
		{columns}
		bind:query
		bind:sort={sorting.sort}
		bind:reversed={sorting.reversed}
	>
		{#snippet actions()}
			{#if showCreate}
				<div class="hidden @min-[44rem]:block"><CreateFab type="artist" inline /></div>
				<div class="@min-[44rem]:hidden"><CreateFab type="artist" /></div>
			{/if}
		{/snippet}
	</LibraryPageHeader>

	{#if !$database}
		<p class="py-4 text-sm text-(--bm-text-muted)" role="status">Loading artists…</p>
	{:else if items.length === 0}
		<p class="py-4 text-sm text-(--bm-text-muted)" role="status">
			{search ? 'No artists match your search.' : 'No artists yet.'}
		</p>
		{#if search}
			<button
				type="button"
				class="library-nav-focus min-h-11 w-fit cursor-pointer rounded-md px-2 text-sm font-semibold text-(--bm-primary) hover:underline"
				onclick={() => (query = '')}>Clear search</button
			>
		{/if}
	{:else}
		<LibrarySortRow
			{columns}
			label="Artist sorting"
			relevance={Boolean(search)}
			layout={artistRowLayout}
			bind:sort={sorting.sort}
			bind:reversed={sorting.reversed}
		/>
		<ArtistList {items} />
	{/if}
</div>
