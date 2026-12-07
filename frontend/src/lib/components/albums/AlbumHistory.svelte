<script lang="ts">
	import { Toast } from 'flowbite-svelte';
	import LibrarySortRow from '$lib/components/common/LibrarySortRow.svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import VirtualLibraryList from '$lib/components/common/VirtualLibraryList.svelte';
	import {
		Accessibility,
		AutoScroller,
		DragDropManager,
		PointerActivationConstraints,
		Scroller,
		defaultPreset,
	} from '@dnd-kit/dom';
	import { onDestroy } from 'svelte';
	import { DragDropProvider, DragOverlay, PointerSensor } from '@dnd-kit/svelte';
	import { useAlbumPodium, type PodiumAlbum } from '$lib/scripts/album-podium.svelte';
	import AlbumHistoryRow, { historyRowLayout } from './AlbumHistoryRow.svelte';
	import AlbumPodium from './AlbumPodium.svelte';
	import { historyColumns, type AlbumSort } from './album-sort';
	import AlbumHistoryDropZone from './AlbumHistoryDropZone.svelte';

	let {
		items,
		allItems,
		showPodium = true,
		sort = $bindable(),
		reversed = $bindable(),
	}: {
		items: PodiumAlbum[];
		allItems: PodiumAlbum[];
		showPodium?: boolean;
		sort: AlbumSort;
		reversed: boolean;
	} = $props();

	const placement = useAlbumPodium(() => allItems);

	const plugins = defaultPreset.plugins.filter((plugin) => plugin !== Accessibility && plugin !== AutoScroller);

	class PodiumPointerSensor extends PointerSensor {
		cancel(event: Event) {
			this.handleCancel(event);
		}
	}

	const sensors = [
		{
			...PointerSensor.configure({
				activationConstraints: ({ pointerType }) =>
					pointerType === 'touch' ?
						[new PointerActivationConstraints.Delay({ value: 180, tolerance: 8 })]
					:	[new PointerActivationConstraints.Distance({ value: 4 })],
			}),
			plugin: PodiumPointerSensor,
		},
	];

	const dragManager = new DragDropManager({ plugins, sensors });
	const scroller = dragManager.registry.plugins.get(Scroller);
	let scrollFrame = 0;

	function queueAutoScroll() {
		if (scrollFrame || !scroller) return;

		scrollFrame = requestAnimationFrame(() => {
			scrollFrame = 0;
			if (!dragManager.dragOperation.status.dragging) return;

			scroller.autoScrolling = scroller.scroll(undefined, { threshold: { x: 0, y: 0.12 } });
			if (scroller.autoScrolling) queueAutoScroll();
		});
	}

	function stopAutoScroll() {
		if (scrollFrame) cancelAnimationFrame(scrollFrame);
		scrollFrame = 0;

		if (scroller) scroller.autoScrolling = false;
	}

	onDestroy(() => {
		stopAutoScroll();
		dragManager.destroy();
	});

	let dragSource = $state<'row' | 'podium' | null>(null);
	let draggedAlbumId = $state<string>();
	let previewOffset = $state({ x: 0, y: 0 });
	let hasPodium = $derived(showPodium && (allItems.length > 0 || placement.custom || placement.loadError));
	let overlap = $derived(hasPodium && items.length > 0 && !placement.loadError);
	let podium = $state<HTMLElement>();
	let scrollProgress = $state(0);
	const podiumFade = $derived(dragSource ? 0 : scrollProgress);

	$effect(() => {
		if (dragSource || !overlap || !podium) {
			if (!dragSource) scrollProgress = 0;
			return;
		}

		const podiumSection = podium;
		placement.slots;

		const scroller = podiumSection.closest<HTMLElement>('[data-library-scroll]');
		const scrollTarget = scroller ?? window;

		function updateScroll() {
			const viewportTop = scroller?.getBoundingClientRect().top ?? 0;
			const { top, height } = podiumSection.getBoundingClientRect();

			scrollProgress = Math.min(1, Math.max(0, (viewportTop - top) / Math.max(1, height)));
		}

		updateScroll();

		scrollTarget.addEventListener('scroll', updateScroll, { passive: true });
		window.addEventListener('resize', updateScroll);

		return () => {
			scrollTarget.removeEventListener('scroll', updateScroll);
			window.removeEventListener('resize', updateScroll);
		};
	});
</script>

<svelte:window
	onblur={(event) => {
		dragManager.registry.sensors.get(PodiumPointerSensor)?.cancel(event);
	}}
/>

<DragDropProvider
	manager={dragManager}
	{plugins}
	{sensors}
	onDragStart={({ operation }) => {
		dragSource = operation.source?.type === 'featured' ? 'podium' : 'row';
		const albumId = operation.source?.data.albumId;
		draggedAlbumId = dragSource === 'row' && typeof albumId === 'string' ? albumId : undefined;
		const rect = operation.source?.element?.getBoundingClientRect();
		if (rect) {
			const { x, y } = operation.position.current;
			previewOffset = { x: x - rect.left, y: y - rect.top };
		}
	}}
	onDragMove={queueAutoScroll}
	onDragEnd={({ canceled, operation }) => {
		stopAutoScroll();
		dragSource = null;
		draggedAlbumId = undefined;

		const albumId = operation.source?.data.albumId;

		if (canceled || typeof albumId !== 'string') return;

		const target = operation.target?.id;

		if (typeof target === 'number' || (target === 'remove' && operation.source?.type === 'featured'))
			void placement.change({ albumId, rank: target === 'remove' ? null : target });
	}}
>
	<DragOverlay dropAnimation={null}>
		{#snippet children(source)}
			{@const { coverUrl, artist } = source.data}
			{#if dragSource}
				<div
					data-podium-drag-preview
					aria-hidden="true"
					style:translate={`calc(${previewOffset.x}px - 50%) calc(${previewOffset.y}px - 100% - 10px)`}
					class="pointer-events-none absolute top-0 left-0 size-14 overflow-hidden rounded-lg shadow-lg shadow-black/40"
				>
					<MediaThumbnail
						variant="card"
						imageUrl={typeof coverUrl === 'string' ? coverUrl : ''}
						label={typeof artist === 'string' ? artist : ''}
					/>
				</div>
			{/if}
		{/snippet}
	</DragOverlay>

	{#if placement.saveError}
		<Toast
			dismissable={false}
			class="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto w-auto max-w-sm border border-(--bm-text)/25 bg-(--bm-canvas) text-(--bm-text) shadow-lg lg:right-6 lg:bottom-6 lg:left-auto"
		>
			<div class="flex flex-wrap items-center gap-2">
				<p class="min-w-0 flex-1">{placement.saveError}</p>
				<button
					type="button"
					disabled={placement.saving}
					onclick={placement.retry}
					class="min-h-9 rounded-md px-2 font-semibold text-(--bm-primary) hover:underline disabled:opacity-50"
				>
					Retry
				</button>
			</div>
		</Toast>
	{/if}

	<div
		{@attach (node) => {
			function keepAlbumDrag(event: TouchEvent) {
				// A quick swipe belongs to the pager. Once the hold activates, only the album should move.
				if (!dragSource) return;
				event.preventDefault();
				event.stopPropagation();
			}
			node.addEventListener('touchmove', keepAlbumDrag, { passive: false });
			return () => node.removeEventListener('touchmove', keepAlbumDrag);
		}}
		style:--album-scroll={podiumFade}
		style:--album-podium-reduced-opacity={podiumFade === 1 ? 0 : 1}
		style:--album-podium-overlap={overlap ? '6rem' : '0px'}
	>
		{#if hasPodium}
			<AlbumPodium
				slots={placement.slots}
				dragging={dragSource !== null}
				disabled={placement.disabled}
				change={placement.change}
				bind:section={podium}
			/>

			{#if placement.loadError}
				<div class="my-3 flex flex-wrap items-center gap-2 rounded-md bg-(--bm-secondary) px-3 py-2 text-sm">
					<p role="status">Could not load your podium.</p>
					<button
						type="button"
						disabled={placement.saving}
						onclick={placement.retry}
						class="min-h-9 rounded-md px-2 font-semibold text-(--bm-primary) hover:underline disabled:opacity-50"
					>
						Retry
					</button>
				</div>
			{/if}
		{/if}

		{#if items.length}
			<AlbumHistoryDropZone
				active={dragSource === 'podium' && !placement.disabled}
				separated={hasPodium && !placement.loadError}
			>
				<LibrarySortRow
					columns={historyColumns}
					label="Album sorting"
					layout={historyRowLayout}
					bind:sort
					bind:reversed
				/>

				<VirtualLibraryList
					{items}
					itemKey={({ album }) => album.id}
					estimatedRowHeight={81}
					draggedId={draggedAlbumId}
				>
					{#snippet row({ album, artist })}
						<AlbumHistoryRow
							{album}
							{artist}
							disabled={!showPodium || placement.disabled}
							change={placement.change}
						/>
					{/snippet}
				</VirtualLibraryList>
			</AlbumHistoryDropZone>
		{/if}
	</div>
</DragDropProvider>
