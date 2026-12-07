<script module lang="ts">
	export const queueRowLayout =
		'@min-[44rem]:grid-cols-[4.5rem_minmax(0,1fr)_minmax(8.5rem,0.4fr)] @min-[62rem]:grid-cols-[5.5rem_minmax(0,1fr)_minmax(8.5rem,0.4fr)] items-center gap-x-2 @min-[44rem]:gap-x-3';
	const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
</script>

<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import { useReturnUrl, withReturnTo } from '$lib/scripts/navigation';
	import { newlyAdded } from '$lib/scripts/newly-added';
	import type { PodiumAlbum } from '$lib/scripts/album-podium.svelte';

	let { album, artist }: PodiumAlbum = $props();
	const returnUrl = useReturnUrl();
	const added = $derived(Date.parse(album.created_at));
</script>

<li>
	<a
		href={withReturnTo(`/album?id=${album.id}&artist_id=${album.artist_id}`, returnUrl())}
		aria-label={`View ${album.title}`}
		class={[
			queueRowLayout,
			'library-nav-focus grid grid-cols-[minmax(0,1fr)_auto] rounded-md px-1 py-2.5 hover:bg-(--bm-secondary)/50 @min-[44rem]:py-3',
		]}
	>
		<div class="flex min-w-0 items-center gap-2.5 @min-[44rem]:col-span-2 @min-[44rem]:gap-4">
			<div
				class="relative w-[clamp(2.5rem,14vw,4.5rem)] shrink-0 @min-[44rem]:w-14 @min-[62rem]:w-[4.5rem] [&_[role=img]]:rounded-md [&_[role=img]]:bg-(--bm-secondary) [&_img]:rounded-md [&_img]:bg-(--bm-secondary)"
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
				<div class="flex items-center gap-1">
					<span
						title={album.title}
						class="line-clamp-2 text-sm font-semibold wrap-anywhere @min-[44rem]:text-lg"
					>
						{album.title}
					</span>
					<RecordSyncBadge entity="album" id={album.id} />
				</div>
				<span class="line-clamp-2 text-xs wrap-anywhere text-(--bm-text-muted) @min-[44rem]:text-sm">
					{artist ?? 'Unknown artist'}
				</span>
			</div>
		</div>
		<div class="flex items-center gap-1.5 whitespace-nowrap @min-[44rem]:gap-2">
			<div class="text-xs text-(--bm-text-muted) @min-[44rem]:text-sm @min-[44rem]:whitespace-normal">
				{#if Number.isFinite(added)}
					<time datetime={album.created_at}>{dateFormat.format(added)}</time>
				{:else}
					<span>No date</span>
				{/if}
			</div>
			<ChevronRight size={16} class="ms-auto shrink-0 text-(--bm-accent)" aria-hidden="true" />
		</div>
	</a>
</li>
