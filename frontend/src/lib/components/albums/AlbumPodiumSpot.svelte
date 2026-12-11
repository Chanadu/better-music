<script lang="ts">
	import { createDroppable } from '@dnd-kit/svelte';
	import { pointerIntersection } from '@dnd-kit/collision';
	import { Plus } from '@lucide/svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import type { PodiumAlbum, PodiumChange } from '$lib/scripts/album-podium.svelte';
	import AlbumPodiumDragLink from './AlbumPodiumDragLink.svelte';

	let {
		rank,
		item,
		disabled,
		dragging,
		change,
		onpick,
	}: {
		rank: number;
		item?: PodiumAlbum;
		disabled: boolean;
		dragging: boolean;
		change: (intent: PodiumChange) => void;
		onpick: (rank: number) => void;
	} = $props();

	const slot = createDroppable({
		collisionDetector: pointerIntersection,
		get id() {
			return rank;
		},
		get disabled() {
			return disabled;
		},
	});
	const available = $derived(dragging && !disabled);
	const targeted = $derived(available && slot.isDropTarget);
	const coverClass = $derived(rank === 1 ? 'max-w-28 sm:max-w-52 lg:max-w-72' : 'max-w-24 sm:max-w-44 lg:max-w-64');
</script>

<li
	aria-label={`Spot ${rank}`}
	{@attach slot.attach}
	data-podium-targeted={targeted ? 'true' : undefined}
	class={[
		'relative isolate flex min-w-0 flex-col justify-end rounded-xl pt-2 after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:transition-opacity after:duration-150 after:ease-out motion-reduce:after:transition-none',
		targeted ? 'after:bm-drop-targeted bg-(--bm-accent)/28'
		: available ? 'after:bm-drop-available bg-(--bm-accent)/14'
		: 'after:bm-drop-available after:opacity-0',
		!dragging &&
			'has-[>a[data-album-draggable]:active]:after:border has-[>a[data-album-draggable]:active]:after:border-solid has-[>a[data-album-draggable]:active]:after:border-(--bm-accent)/60 has-[>a[data-album-draggable]:active]:after:opacity-100',
	]}
>
	{#if item}
		<AlbumPodiumDragLink
			album={item.album}
			artist={item.artist}
			featured
			{disabled}
			{change}
			class="group block rounded-lg text-center focus-visible:outline-2 focus-visible:outline-(--bm-accent)"
		>
			<div data-podium-cover class={['mx-auto w-full px-1.5 sm:px-3', coverClass]}>
				<MediaThumbnail variant="card" imageUrl={item.album.cover_url ?? ''} label={item.artist} />
			</div>
			<div class="mt-2 mb-2 px-1">
				<p
					class="line-clamp-2 text-sm leading-snug font-semibold wrap-anywhere group-hover:text-(--bm-primary) sm:text-base"
				>
					{item.album.title}
				</p>
				<p class="line-clamp-2 text-xs wrap-anywhere text-(--bm-text-muted) sm:text-sm">
					{item.artist ?? 'Unknown artist'}
				</p>
			</div>
		</AlbumPodiumDragLink>
	{:else}
		<div class={['mx-auto mb-4 w-full px-1.5 sm:px-3', coverClass]}>
			<button
				type="button"
				data-podium-cover
				aria-label={`Choose album for spot ${rank}`}
				aria-haspopup="dialog"
				class="library-nav-focus grid aspect-square w-full cursor-pointer place-items-center rounded-xl border border-dashed border-(--bm-text)/30 bg-(--bm-secondary)/30 text-(--bm-text-muted) hover:border-(--bm-accent) hover:text-(--bm-primary) disabled:cursor-not-allowed disabled:opacity-60"
				disabled={disabled || dragging}
				onclick={() => onpick(rank)}
			>
				<Plus size={22} aria-hidden="true" />
			</button>
		</div>
	{/if}
	<div
		data-podium-base
		class={[
			'relative isolate pt-2 text-xl font-semibold opacity-[calc(1-var(--album-scroll,0))] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-(--album-podium-overlap,7rem) before:-z-10 before:rounded-t-2xl before:bg-linear-to-b before:from-(--bm-secondary) before:to-transparent before:opacity-80 motion-reduce:opacity-(--album-podium-reduced-opacity) sm:text-2xl',
			'text-center',
			rank === 1 ? 'h-12 sm:h-24' : 'h-7 sm:h-14',
		]}
	>
		<span class="sr-only">Rank </span>{rank}
	</div>
</li>
