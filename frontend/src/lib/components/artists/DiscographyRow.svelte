<script module lang="ts">
	export const discographyRowLayout =
		'items-center gap-x-2 sm:gap-x-3 @min-[44rem]:grid-cols-[minmax(0,1fr)_minmax(6rem,0.35fr)_minmax(5.5rem,0.45fr)_11rem_1rem] @min-[44rem]:gap-x-4';
	const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
</script>

<script lang="ts">
	import { CalendarDays, ChevronRight } from '@lucide/svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import RatingStars from '$lib/components/common/RatingStars.svelte';
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import { albumDetailHref, useReturnUrl, withReturnTo } from '$lib/scripts/navigation';
	import { newlyAdded } from '$lib/scripts/newly-added';
	import type { Album } from '$lib/scripts/types';

	let { album, showAddedDate }: { album: Album; showAddedDate: boolean } = $props();
	const returnUrl = useReturnUrl();
	const listenedAt = $derived(album.listened ? album.listened_at : null);
	const added = $derived(formatDate(album.created_at));
	const listened = $derived(formatDate(listenedAt));
	const rating = $derived(album.listened ? album.rating : null);

	function formatDate(timestamp?: string | null) {
		if (!timestamp) return null;
		const date = Date.parse(timestamp.length === 10 ? `${timestamp}T00:00:00` : timestamp);
		return Number.isFinite(date) ? dateFormat.format(date) : null;
	}
</script>

<li>
	<a
		href={withReturnTo(albumDetailHref(album.id, album.artist_id), returnUrl())}
		aria-label={`View ${album.title}${typeof rating === 'number' ? `, rated ${rating} out of ${rating > 5 ? 10 : 5}` : ''}`}
		class={[
			discographyRowLayout,
			'library-nav-focus grid grid-cols-[minmax(0,1fr)_auto_1rem] rounded-md px-1 py-2 hover:bg-(--bm-secondary)/50',
		]}
	>
		<div class="flex min-w-0 items-center gap-2 sm:gap-3">
			<div
				class="relative w-[clamp(2.75rem,13vw,4rem)] shrink-0 [&_[role=img]]:rounded-md [&_[role=img]]:bg-(--bm-secondary) [&_img]:rounded-md"
			>
				<div aria-hidden="true">
					<MediaThumbnail variant="card" imageUrl={album.cover_url ?? ''} label={album.title} />
				</div>
				{#if $newlyAdded.albumIds.has(album.id)}
					<span class="absolute -top-1 -left-1 size-2.5 rounded-full bg-(--bm-accent)" title="Newly added">
						<span class="sr-only">Newly added</span>
					</span>
				{/if}
			</div>

			<div class="min-w-0">
				<span class="line-clamp-2 font-semibold wrap-anywhere @min-[44rem]:text-lg">
					{album.title}
					<RecordSyncBadge entity="album" id={album.id} />
				</span>
				{#if album.year != null}
					<span class="block text-xs text-(--bm-text-muted) @min-[44rem]:hidden">{album.year}</span>
				{/if}
			</div>
		</div>
		<span class="hidden text-sm text-(--bm-text-muted) @min-[44rem]:block">{album.year ?? '—'}</span>
		<div class="flex flex-col items-end gap-0.5 @min-[44rem]:contents">
			<div>
				{#if typeof rating === 'number' && rating <= 5}
					<RatingStars {rating} decorative />
				{:else if typeof rating === 'number'}
					<span class="text-xs text-(--bm-text-muted)">{rating}/10</span>
				{/if}
			</div>
			<div class="text-xs whitespace-nowrap text-(--bm-text-muted)">
				<div class="hidden items-center gap-1.5 text-sm @min-[44rem]:flex">
					<CalendarDays size={15} class="shrink-0 text-(--bm-accent)" aria-hidden="true" />
					{#if added}
						<time datetime={album.created_at}>{added}</time>
					{:else}
						<span>No date</span>
					{/if}
				</div>
				{#if listened && listenedAt}
					<div class="mt-0.5 hidden @min-[44rem]:block">
						Listened <time datetime={listenedAt}>{listened}</time>
					</div>
				{/if}
				<div class="@min-[44rem]:hidden">
					{#if !showAddedDate && listened && listenedAt}
						<span class="block">Listened</span>
						<time datetime={listenedAt}>{listened}</time>
					{:else if added}
						<span class="block">Added</span>
						<time datetime={album.created_at}>{added}</time>
					{/if}
				</div>
			</div>
		</div>
		<ChevronRight size={16} class="text-(--bm-accent)" aria-hidden="true" />
	</a>
</li>
