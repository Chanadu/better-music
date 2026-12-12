<script lang="ts">
	import { page } from '$app/state';
	import { listenedInPeriod, listeningPeriods, parseListeningPeriod } from '$lib/scripts/listening-period';
	import { Headphones, LibraryBig, SearchX } from '@lucide/svelte';
	import { database } from '$lib/scripts/database';
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { slide } from 'svelte/transition';
	import { createLibrarySearch } from '$lib/scripts/library-search';
	import { useSortPreference } from '$lib/scripts/sort-preferences.svelte';
	import AlbumHistory from './AlbumHistory.svelte';
	import AlbumFilterPills from './AlbumFilterPills.svelte';
	import AlbumQueue from './AlbumQueue.svelte';
	import { historyColumns, queueColumns, sortAlbums } from './album-sort';
	import NextAlbum from './NextAlbum.svelte';
	import LibraryPageHeader from '../common/LibraryPageHeader.svelte';
	import CreateFab from '../create/CreateFab.svelte';

	let {
		mode,
		query = $bindable(''),
		showCreate = true,
	}: { mode: 'listened' | 'unlistened'; query?: string; showCreate?: boolean } = $props();

	const queueHeading = $props.id();
	const reduceMotion = new MediaQuery('(prefers-reduced-motion: reduce)');
	const queueMotionDuration = $derived(reduceMotion.current ? 0 : 180);

	const listened = $derived(mode === 'listened');
	const columns = $derived(listened ? historyColumns : queueColumns);
	const allItems = $derived.by(() => {
		if (!$database) return [];

		const artists = new Map($database.artists.map((artist) => [artist.id, artist.name]));
		return $database.albums
			.filter((album) => album.listened === listened)
			.map((album) => ({ album, artist: artists.get(album.artist_id) }));
	});

	const ratingFilter = $derived(
		listened && page.url.pathname === '/albums' ? page.url.searchParams.get('rating') : null,
	);
	const rating = $derived(ratingFilter && /^[1-5]$/.test(ratingFilter) ? Number(ratingFilter) : null);
	const period = $derived(parseListeningPeriod(rating === null ? null : page.url.searchParams.get('period')));
	const periodLabel = $derived(listeningPeriods.find(({ value }) => value === period)?.label ?? 'All time');
	const filteredItems = $derived.by(() => {
		if (rating === null) return allItems;
		const now = new Date();
		return allItems.filter(({ album }) => album.rating === rating && listenedInPeriod(album, period, now));
	});

	let appliedFilter = '';
	$effect.pre(() => {
		const filter = rating === null ? '' : `${rating}:${period}`;
		if (filter && filter !== appliedFilter) query = '';
		appliedFilter = filter;
	});

	const sorting = useSortPreference(
		() => `bettermusic:sort:${listened ? 'albums' : 'listen'}`,
		untrack(() => columns.map((column) => column.value)),
		{ sort: untrack(() => (listened ? 'listened' : 'added')), reversed: false },
	);

	const search = $derived(query.trim());
	const searchAlbums = $derived(createLibrarySearch(filteredItems, ['album.title', 'artist']));
	const items = $derived(
		search ? searchAlbums(search) : sortAlbums(filteredItems.slice(), sorting.sort, sorting.reversed),
	);
</script>

{#snippet collectionStatus()}
	{#if !$database}
		<p class="py-6 text-sm text-(--bm-text-muted)" role="status">Loading albums…</p>
	{:else if !items.length}
		<div class="mx-auto grid max-w-sm justify-items-center gap-3 px-4 py-16 text-center" aria-live="polite">
			{#if search}
				<SearchX size={42} class="text-(--bm-accent)" aria-hidden="true" />
				<h2 class="text-xl font-semibold">{listened ? 'No albums found' : 'No queued albums found'}</h2>
				<p class="text-sm wrap-anywhere text-(--bm-text-muted)">No albums match “{search}”.</p>
				<button
					type="button"
					onclick={() => (query = '')}
					class="min-h-11 cursor-pointer rounded-lg px-4 text-sm font-semibold text-(--bm-primary) hover:bg-(--bm-secondary) focus-visible:outline-2 focus-visible:outline-(--bm-accent)"
				>
					Clear search
				</button>
			{:else if rating !== null}
				<LibraryBig size={42} class="text-(--bm-accent)" aria-hidden="true" />
				<h2 class="text-xl font-semibold">No albums match these filters</h2>
			{:else if listened}
				<LibraryBig size={42} class="text-(--bm-accent)" aria-hidden="true" />
				<h2 class="text-xl font-semibold">No listened albums yet</h2>
				<p class="text-sm text-(--bm-text-muted)">Add an album you’ve listened to to start your history.</p>
				<div class={showCreate ? '@min-[44rem]:hidden' : undefined}><CreateFab type="album" inline /></div>
			{:else}
				<Headphones size={48} class="text-(--bm-accent)" aria-hidden="true" />
				<h2 class="text-xl font-semibold">Nothing in your queue</h2>
				<p class="text-sm text-(--bm-text-muted)">Add an album to listen to later.</p>
				<div class={showCreate ? '@min-[44rem]:hidden' : undefined}><CreateFab type="album" inline /></div>
			{/if}
		</div>
	{/if}
{/snippet}

<div class="@container mx-auto max-w-6xl bg-(--bm-canvas) py-4 text-(--bm-text) lg:py-6">
	{#if listened}
		<LibraryPageHeader
			title="Albums"
			itemName="album"
			{columns}
			bind:query
			bind:sort={sorting.sort}
			bind:reversed={sorting.reversed}
		>
			{#snippet actions()}
				{#if showCreate}<CreateFab type="album" inline />{/if}
			{/snippet}
		</LibraryPageHeader>
		{#if rating !== null}
			<AlbumFilterPills {rating} {periodLabel} onclear={() => (query = '')} />
		{/if}
		{#if $database}
			<AlbumHistory
				{items}
				{allItems}
				showPodium={rating === null && (!search || items.length > 0)}
				resultsFirst={Boolean(search)}
				relevance={Boolean(search)}
				bind:sort={sorting.sort}
				bind:reversed={sorting.reversed}
			/>
		{/if}
		{@render collectionStatus()}
	{:else}
		{@const showNext = !$database || allItems.length > 0}
		<header class="mb-5 flex min-h-11 items-center justify-between gap-3 @min-[44rem]:mb-6">
			<h1 class="text-3xl font-semibold tracking-tight lg:text-4xl">Listen</h1>
			{#if showCreate}<CreateFab type="album" inline />{/if}
		</header>
		<div class="grid items-start gap-4 lg:gap-8 lg:has-[>[data-next-up]]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
			{#if showNext}
				<div class="min-w-0 lg:sticky lg:top-6" data-next-up out:slide={{ duration: queueMotionDuration }}>
					<NextAlbum compact />
				</div>
			{/if}
			<section aria-labelledby={queueHeading} class="min-w-0">
				<div class="[&_[data-library-controls]]:mb-3">
					<LibraryPageHeader
						title="Queue"
						heading="h2"
						headingId={queueHeading}
						itemName="queue"
						{columns}
						bind:query
						bind:sort={sorting.sort}
						bind:reversed={sorting.reversed}
					/>
				</div>
				{#if $database}
					<AlbumQueue
						{items}
						motionDuration={queueMotionDuration}
						relevance={Boolean(search)}
						bind:sort={sorting.sort}
						bind:reversed={sorting.reversed}
					/>
				{/if}
				<div class="peer-has-[li]:hidden">{@render collectionStatus()}</div>
			</section>
		</div>
	{/if}
</div>
