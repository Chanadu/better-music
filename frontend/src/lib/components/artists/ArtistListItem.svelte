<script module lang="ts">
	import type { Artist } from '$lib/scripts/types';

	export type ArtistListEntry = { artist: Artist; albumCount: number; averageRating: number | null };

	export const artistRowLayout =
		'items-center gap-x-3 @min-[44rem]:grid-cols-[minmax(0,1fr)_8rem_10rem_1rem] @min-[44rem]:gap-x-4';
</script>

<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import RatingStars from '$lib/components/common/RatingStars.svelte';
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import { artistDetailHref, useReturnUrl, withReturnTo } from '$lib/scripts/navigation';
	import { newlyAdded } from '$lib/scripts/newly-added';

	let { artist, albumCount, averageRating }: ArtistListEntry = $props();
	const returnUrl = useReturnUrl();
	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
	const addedDate = $derived(new Date(artist.created_at));
</script>

<a
	href={withReturnTo(artistDetailHref(artist.id), returnUrl())}
	class={[
		artistRowLayout,
		'library-nav-focus grid grid-cols-[auto_minmax(0,1fr)_auto] rounded-md px-1 py-2.5 hover:bg-(--bm-secondary)/60 @min-[21rem]:grid-cols-[auto_minmax(0,1fr)_auto_auto]',
	]}
>
	<div class="contents @min-[44rem]:flex @min-[44rem]:min-w-0 @min-[44rem]:items-center @min-[44rem]:gap-4">
		<div class="relative row-span-2 @min-[21rem]:row-span-1">
			<MediaThumbnail variant="artist-list" imageUrl={artist.cover_url ?? ''} label={artist.name} />
			{#if $newlyAdded.artistIds.has(artist.id)}
				<span class="absolute -top-1 -left-1 size-2.5 rounded-full bg-(--bm-accent)" title="Newly added">
					<span class="sr-only">Newly added</span>
				</span>
			{/if}
		</div>

		<div class="min-w-0">
			<span class="line-clamp-2 text-sm font-semibold wrap-anywhere @min-[44rem]:text-base">
				{artist.name}
				<RecordSyncBadge entity="artist" id={artist.id} />
			</span>
			<span class="block text-xs text-(--bm-text-muted) @min-[44rem]:text-sm">
				{albumCount}
				{albumCount === 1 ? 'album' : 'albums'}
			</span>
		</div>
	</div>

	<div
		class="col-start-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 @min-[21rem]:col-start-3 @min-[21rem]:row-start-1 @min-[21rem]:flex-col @min-[21rem]:items-end @min-[21rem]:pt-0 @min-[44rem]:contents"
	>
		{#if averageRating === null}
			<span class="text-xs text-(--bm-text-muted)">Unrated</span>
		{:else}
			{@const displayedRating = averageRating.toFixed(1)}
			<span
				class="inline-flex items-center gap-1.5 text-xs font-semibold text-(--bm-primary) @min-[44rem]:text-sm"
			>
				<span class="sr-only">Average rating</span>
				{#if averageRating <= 5}
					<RatingStars rating={Number(displayedRating)} size={13} decorative />
					<span>{displayedRating}<span class="sr-only"> out of 5</span></span>
				{:else}
					{displayedRating}/10
				{/if}
			</span>
		{/if}

		<span class="text-xs text-(--bm-text-muted) @min-[44rem]:text-sm">
			{#if Number.isFinite(addedDate.getTime())}
				Added <time datetime={artist.created_at}>{dateFormatter.format(addedDate)}</time>
			{/if}
		</span>
	</div>

	<ChevronRight
		size={16}
		class="col-start-3 row-start-1 text-(--bm-text-muted) @min-[21rem]:col-start-4"
		aria-hidden="true"
	/>
</a>
