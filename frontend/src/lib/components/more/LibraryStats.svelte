<script lang="ts">
	import { Headphones, ListMusic, Star, Users } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import ListeningPeriodControl from './ListeningPeriodControl.svelte';
	import RatingDistributionChart from './RatingDistributionChart.svelte';
	import { database, needsInitialLibrarySync } from '$lib/scripts/database';
	import { listenedInPeriod, parseListeningPeriod, type ListeningPeriod } from '$lib/scripts/listening-period';
	import { sessionStorageSafe } from '$lib/scripts/storage';

	const stars = [1, 2, 3, 4, 5] as const;

	let timeFilter = $state<ListeningPeriod>('all');

	const periodKey = 'bettermusic:more:listening-period';

	onMount(() => {
		timeFilter = parseListeningPeriod(sessionStorageSafe.get(periodKey));
	});

	function selectPeriod(period: ListeningPeriod) {
		timeFilter = period;
		sessionStorageSafe.set(periodKey, period);
	}

	let stats = $derived.by(() => {
		const albums = $database?.albums ?? [];
		const now = new Date();
		const listenedAlbums = albums.filter((album) => listenedInPeriod(album, timeFilter, now));
		const ratings = listenedAlbums.flatMap(({ rating }) =>
			typeof rating === 'number' && Number.isInteger(rating) && rating >= 1 && rating <= 5 ? [rating] : [],
		);
		const distribution = stars.map((rating) => ({
			rating,
			count: ratings.filter((value) => value === rating).length,
		}));

		return {
			listened: listenedAlbums.length,
			artists: new Set(listenedAlbums.map((album) => album.artist_id)).size,
			queued: albums.filter((album) => !album.listened).length,
			averageRating:
				ratings.length > 0 ? ratings.reduce((total, rating) => total + rating, 0) / ratings.length : null,
			distribution,
		};
	});
</script>

<section aria-label="Your library">
	{#if $needsInitialLibrarySync}
		<p class="py-5 text-sm text-(--more-muted)">Statistics will appear after your library downloads.</p>
	{:else if !$database}
		<p class="min-h-48 py-5 text-sm text-(--more-muted)" role="status">Loading library stats…</p>
	{:else}
		<div>
			<ListeningPeriodControl bind:period={() => timeFilter, selectPeriod}>
				<h3 id="rating-distribution-heading" class="pe-28 text-sm font-semibold sm:text-base lg:pe-0">
					Rating distribution
				</h3>
			</ListeningPeriodControl>
			{#if stats.distribution.some(({ count }) => count > 0)}
				<RatingDistributionChart distribution={stats.distribution} period={timeFilter} />
			{:else}
				<p class="mt-4 rounded-lg bg-(--more-button-bg)/35 p-4 text-sm text-(--more-muted)">
					No ratings in this period. Listens with a rating appear here.
				</p>
			{/if}
		</div>

		<p class="mt-6 text-sm text-(--more-muted)">Period filters listens, artists, and ratings.</p>
		<dl class="mt-3 grid grid-cols-2 gap-2.5 tabular-nums sm:gap-4 lg:mt-9">
			{#each [{ label: 'Albums listened', value: stats.listened, icon: Headphones, tone: 'text-(--more-primary)' }, { label: 'Artists', value: stats.artists, icon: Users, tone: 'text-(--more-stat-artists)' }, { label: 'Current queue', value: stats.queued, icon: ListMusic, tone: 'text-(--more-stat-queue)' }, { label: 'Average rating', value: stats.averageRating?.toFixed(1), icon: Star, tone: 'text-(--more-stat-rating)', unit: '/5' }] as { label, value, icon: Icon, tone, unit } (label)}
				<div class={['library-stat-card bg-(--more-button-bg)/55', tone]}>
					<dt
						class="flex items-center gap-1.5 text-xs leading-tight font-medium text-(--more-muted) sm:text-sm"
					>
						<Icon size={15} class={['shrink-0', tone]} aria-hidden="true" />
						{label}
					</dt>
					<dd class="text-2xl leading-none font-semibold tracking-tight wrap-anywhere sm:text-3xl">
						{value ?? '—'}{#if unit && value !== undefined}<span
								class="text-sm font-medium tracking-normal text-(--more-muted)">{unit}</span
							>{/if}
					</dd>
				</div>
			{/each}
		</dl>
	{/if}
</section>
