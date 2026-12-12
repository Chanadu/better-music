<script lang="ts">
	import type { ListeningPeriod } from '$lib/scripts/listening-period';
	import { ratingColor } from '$lib/scripts/rating-colors';

	type RatingCount = { rating: number; count: number };

	let { distribution, period }: { distribution: RatingCount[]; period: ListeningPeriod } = $props();
	let maximum = $derived(Math.max(...distribution.map(({ count }) => count), 1));
</script>

<figure class="mt-3" aria-labelledby="rating-distribution-heading">
	<figcaption class="text-sm text-(--more-muted)">Select a rating to see its albums.</figcaption>
	<ol
		role="list"
		class="relative mt-5 grid grid-cols-5 gap-2.5 px-1 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-7 before:h-px before:bg-(--more-muted)/40 sm:gap-3"
	>
		{#each distribution as { rating, count } (rating)}
			{@const summary = `${rating} ${rating === 1 ? 'star' : 'stars'}, ${count} ${count === 1 ? 'album' : 'albums'}`}
			<li class="min-w-0 text-center">
				{#if count > 0}
					<a
						href={`/albums?rating=${rating}&period=${period}`}
						title={summary}
						aria-label={`View ${count} ${count === 1 ? 'album' : 'albums'} rated ${rating} ${rating === 1 ? 'star' : 'stars'}`}
						class="library-nav-focus block rounded-md hover:bg-(--more-button-bg)/45"
					>
						{@render bar(rating, count)}
					</a>
				{:else}
					<div title={summary}>
						<span class="sr-only">{summary}</span>
						{@render bar(rating, count)}
					</div>
				{/if}
			</li>
		{/each}
	</ol>
</figure>

{#snippet bar(rating: number, count: number)}
	<div class="relative flex h-27 items-end sm:h-36 lg:h-[clamp(12rem,30vh,24rem)]" aria-hidden="true">
		<div
			class="relative flex w-full items-start justify-center rounded-t-md transition-[height] duration-200 motion-reduce:transition-none"
			class:min-h-1={count > 0}
			style:background-color={ratingColor(rating * 2)}
			style:height={`${(count / maximum) * 100}%`}
		>
			<span class="absolute bottom-full mb-1 text-xs font-medium text-(--more-muted) tabular-nums">{count}</span>
		</div>
	</div>
	<span
		class="flex h-7 items-end justify-center gap-0.5 text-xs font-semibold text-(--more-muted) tabular-nums"
		aria-hidden="true">{rating}<span>★</span></span
	>
{/snippet}
