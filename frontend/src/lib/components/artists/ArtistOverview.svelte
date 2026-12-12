<script lang="ts">
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import RatingStars from '$lib/components/common/RatingStars.svelte';
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import SpotifyLink from '$lib/components/common/SpotifyLink.svelte';
	import type { Artist } from '$lib/scripts/types';
	import ArtistStats from './ArtistStats.svelte';

	let {
		artist,
		albumCount,
		listenedCount,
		averageRating,
	}: {
		artist: Artist;
		albumCount: number;
		listenedCount: number;
		averageRating: number | null;
	} = $props();
</script>

<div class="grid items-start lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-8 xl:gap-10">
	<div
		class="relative aspect-[5/4] overflow-hidden max-lg:-mt-[calc(0.5rem+var(--library-safe-top))] max-lg:-mr-[max(1rem,env(safe-area-inset-right))] max-lg:-ml-[max(1rem,env(safe-area-inset-left))] max-lg:max-h-112 lg:aspect-[3/2] lg:rounded-xl [&>div:first-child]:absolute [&>div:first-child]:inset-0 [&>div:first-child]:h-full [&>div:first-child>*]:rounded-none"
	>
		<MediaThumbnail
			variant="artist-preview"
			imageUrl={artist.cover_url ?? undefined}
			alt={`${artist.name} artist portrait`}
			label={artist.name}
		/>
		<div
			class="from-base-300 via-base-300/85 pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t via-30% to-transparent lg:hidden [html[data-theme=bettermusic]_&]:from-(--bm-canvas) [html[data-theme=bettermusic]_&]:via-(--bm-canvas)/85"
		></div>
	</div>

	<div class="relative -mt-12 min-w-0 lg:mt-0 lg:pt-2">
		<h1 class="text-3xl leading-[1.1] font-extrabold tracking-tight wrap-break-word sm:text-5xl xl:text-6xl">
			{artist.name}
			<RecordSyncBadge entity="artist" id={artist.id} linkToRecovery />
		</h1>
		<div class="mt-2 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 sm:mt-3">
			<div role="group" aria-label="Average rating">
				{#if averageRating === null}
					<span class="text-(--bm-text-muted)">Unrated</span>
				{:else if averageRating <= 5}
					<RatingStars rating={Number(averageRating.toFixed(1))} size={24} class="gap-1.5 sm:gap-2" />
				{:else}
					<span class="font-semibold text-(--bm-primary)">{averageRating.toFixed(1)}/10</span>
				{/if}
			</div>
			{#if artist.spotify_id}
				<SpotifyLink entity="artist" id={artist.spotify_id} />
			{/if}
		</div>

		<ArtistStats {albumCount} {listenedCount} addedAt={artist.created_at} />
	</div>
</div>
