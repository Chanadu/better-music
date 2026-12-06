<script module lang="ts">
	export const historyRowLayout =
		'grid-cols-[clamp(2.5rem,5vw,3.5rem)_minmax(0,1fr)_auto] items-center gap-x-3 @min-[21rem]:grid-cols-[clamp(2.5rem,5vw,3.5rem)_minmax(0,1fr)_auto_auto] @min-[44rem]:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(5rem,0.8fr)_minmax(7rem,0.8fr)_1rem]';
	const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
</script>

<script lang="ts">
	import { ChevronRight, Star } from '@lucide/svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import { newlyAdded } from '$lib/scripts/newly-added';
	import type { PodiumAlbum, PodiumChange } from '$lib/scripts/album-podium.svelte';
	import AlbumPodiumDragLink from './AlbumPodiumDragLink.svelte';

	let {
		album,
		artist,
		disabled,
		change,
	}: PodiumAlbum & {
		disabled: boolean;
		change: (intent: PodiumChange) => void;
	} = $props();

	const rating = $derived(album.rating);
	const listenedAt = $derived(album.listened_at ?? '');
	const date = $derived(Date.parse(listenedAt.length === 10 ? `${listenedAt}T00:00:00` : listenedAt));
</script>

<li>
	<AlbumPodiumDragLink
		{album}
		{artist}
		{disabled}
		{change}
		class={[
			historyRowLayout,
			'grid rounded-md px-1 py-3 hover:bg-(--bm-secondary)/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent)',
		]}
	>
		<div class="col-span-2 flex min-w-0 items-center gap-3 @min-[44rem]:col-span-1">
			<div class="relative shrink-0">
				<MediaThumbnail imageUrl={album.cover_url ?? ''} label={artist} />

				{#if $newlyAdded.albumIds.has(album.id)}
					<span class="absolute -top-1 -left-1 size-2.5 rounded-full bg-(--bm-accent)" title="Newly added">
						<span class="sr-only">Newly added</span>
					</span>
				{/if}
			</div>

			<div class="min-w-0">
				<span class="line-clamp-2 text-sm font-semibold wrap-anywhere @min-[44rem]:text-base">
					{album.title}
					<RecordSyncBadge entity="album" id={album.id} />
				</span>
				<span class="line-clamp-2 text-sm wrap-anywhere text-(--bm-text-muted) @min-[44rem]:hidden">
					{artist ?? 'Unknown artist'}
				</span>
			</div>
		</div>
		<span class="hidden text-sm wrap-anywhere text-(--bm-text-muted) @min-[44rem]:line-clamp-2">
			{artist ?? 'Unknown artist'}
		</span>
		<div
			class="col-start-2 row-start-2 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--bm-text-muted) @min-[21rem]:col-start-3 @min-[21rem]:row-start-1 @min-[21rem]:mt-0 @min-[21rem]:flex-col @min-[21rem]:items-end @min-[44rem]:contents"
		>
			<span>
				{#if rating != null && rating >= 1 && rating <= 5}
					<span class="sr-only">{rating} out of 5 stars</span>
					<span class="flex gap-0.5" aria-hidden="true">
						{#each [1, 2, 3, 4, 5] as star (star)}
							<Star
								size={14}
								fill="currentColor"
								strokeWidth={0}
								class={star <= rating ? 'text-(--bm-rating-filled)' : 'text-(--bm-text-muted)/30'}
							/>
						{/each}
					</span>
				{:else}
					{rating == null ? 'Unrated' : `${rating}/10`}
				{/if}
			</span>
			{#if Number.isFinite(date)}
				<time class="whitespace-nowrap @min-[44rem]:text-sm" datetime={album.listened_at ?? undefined}>
					{dateFormat.format(date)}
				</time>
			{:else}
				<span class="@min-[44rem]:text-sm">No date</span>
			{/if}
		</div>
		<ChevronRight
			size={16}
			class="col-start-3 row-start-1 text-(--bm-text-muted) @min-[21rem]:col-start-4 @min-[44rem]:col-start-5"
			aria-hidden="true"
		/>
	</AlbumPodiumDragLink>
</li>
