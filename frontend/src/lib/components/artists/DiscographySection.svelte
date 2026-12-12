<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import { Button } from 'flowbite-svelte';
	import LibraryPageHeader from '$lib/components/common/LibraryPageHeader.svelte';
	import LibrarySortRow from '$lib/components/common/LibrarySortRow.svelte';
	import { createLibrarySearch } from '$lib/scripts/library-search';
	import { useSortPreference } from '$lib/scripts/sort-preferences.svelte';
	import type { Album } from '$lib/scripts/types';
	import DiscographyRow, { discographyRowLayout } from './DiscographyRow.svelte';

	let { albums, onadd }: { albums: Album[]; onadd: () => void } = $props();
	const headingId = $props.id();
	const columns = [
		{ label: 'Album', value: 'album', ascending: true },
		{ label: 'Release year', shortLabel: 'Year', value: 'year', ascending: false },
		{ label: 'Rating', value: 'rating', ascending: false },
		{ label: 'Date added', shortLabel: 'Added', value: 'added', ascending: false },
	] as const;
	const sorting = useSortPreference(
		() => 'bettermusic:sort:discography',
		columns.map((column) => column.value),
		{ sort: 'year', reversed: false },
	);
	let query = $state('');
	const searchAlbums = $derived(createLibrarySearch(albums, ['title']));

	const items = $derived.by(() => {
		const direction = sorting.reversed ? -1 : 1;
		return searchAlbums(query.trim()).sort((a, b) => {
			const byTitle = a.title.localeCompare(b.title);
			const sort = sorting.sort;
			if (sort === 'album') return direction * byTitle;

			const left = sortValue(a, sort);
			const right = sortValue(b, sort);
			if (left === null && right !== null) return 1;
			if (left !== null && right === null) return -1;
			return direction * ((right ?? 0) - (left ?? 0) || byTitle);
		});
	});

	function sortValue(album: Album, sort: 'year' | 'rating' | 'added') {
		switch (sort) {
			case 'year':
				return album.year ?? null;
			case 'rating':
				return album.listened ? (album.rating ?? null) : null;
			case 'added': {
				const date = Date.parse(album.created_at);
				return Number.isFinite(date) ? date : null;
			}
		}
	}
</script>

<section
	class="@container mt-5 border-t border-(--bm-text-muted)/25 pt-4 lg:mt-7 lg:border-t-0 lg:pt-0 [&_[data-library-controls]]:mb-2"
	aria-labelledby={headingId}
>
	<LibraryPageHeader
		title="Discography"
		heading="h2"
		{headingId}
		itemName="discography"
		relevanceOnSearch={false}
		{columns}
		bind:query
		bind:sort={sorting.sort}
		bind:reversed={sorting.reversed}
	>
		{#snippet actions()}
			<Button
				type="button"
				color="alternative"
				class="library-primary-action fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(0.25rem+var(--library-bottom-spacing))] z-20 size-11 justify-center gap-2 rounded-full p-0! lg:static lg:w-auto lg:rounded-lg lg:px-4!"
				onclick={onadd}
				aria-label="Add album"
			>
				<Plus size={20} aria-hidden="true" />
				<span class="hidden lg:inline">Add album</span>
			</Button>
		{/snippet}
	</LibraryPageHeader>

	{#if albums.length}
		<LibrarySortRow
			{columns}
			label="Discography sorting"
			layout={discographyRowLayout}
			bind:sort={sorting.sort}
			bind:reversed={sorting.reversed}
		/>
	{/if}

	{#if items.length}
		<ul class="divide-y divide-(--bm-text-muted)/20 pt-1 max-lg:pb-9">
			{#each items as album (album.id)}
				<DiscographyRow {album} showAddedDate={sorting.sort === 'added'} />
			{/each}
		</ul>
	{:else}
		<p class="py-5 text-sm text-(--bm-text-muted)" role="status">
			{albums.length ? 'No albums match your search.' : 'No albums yet.'}
		</p>
		{#if albums.length && query.trim()}
			<button
				type="button"
				class="library-nav-focus min-h-11 w-fit cursor-pointer rounded-md px-2 text-sm font-semibold text-(--bm-primary) hover:underline"
				onclick={() => (query = '')}>Clear search</button
			>
		{/if}
	{/if}
</section>
