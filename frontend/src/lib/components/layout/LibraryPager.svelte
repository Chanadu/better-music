<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import emblaCarouselSvelte from 'embla-carousel-svelte';
	import type { EmblaCarouselType, EmblaOptionsType } from 'embla-carousel';
	import { untrack } from 'svelte';
	import CreateFab from '$lib/components/create/CreateFab.svelte';
	import { database } from '$lib/scripts/database';
	import { destinations, tabIndex, type TabHref } from '$lib/scripts/library-navigation';
	import type { LibraryScrollPositions } from '$lib/scripts/library-scroll';
	import LibraryTabContent from './LibraryTabContent.svelte';

	let {
		positions,
		queries = $bindable(),
		onpreview,
	}: {
		positions: LibraryScrollPositions;
		queries: Record<TabHref, string>;
		onpreview: (href: TabHref | undefined) => void;
	} = $props();

	const routeIndex = $derived(tabIndex(page.url.pathname));
	const startIndex = untrack(() => Math.max(0, routeIndex));
	let selectedIndex = $state(startIndex);
	let dragIndex = $state<number>();
	const selectedHref = $derived(destinations[selectedIndex]?.href);
	const previewHref = $derived(destinations[dragIndex ?? selectedIndex]?.href);
	const showAlbumCreate = $derived(
		(selectedHref === '/albums' || selectedHref === '/listen') &&
			(!$database ||
				$database.albums.some(({ listened }) => (selectedHref === '/albums' ? listened : !listened))),
	);
	let api = $state<EmblaCarouselType>();
	let gesture: 'idle' | 'dragging' | 'settling' = 'idle';
	let navigation: { target: number } | undefined;

	const options: EmblaOptionsType = {
		startIndex,
		loop: false,
		align: 'start',
		slidesToScroll: 1,
		duration: 20,
		watchFocus: false,
		watchDrag: (_instance, event) => {
			if (document.querySelector('dialog[open], [aria-modal="true"]')) return false;

			if (
				event.target instanceof Element &&
				(event.target.closest(
					'input, textarea, select, button, summary, [contenteditable], [role="slider"], [data-no-page-swipe]',
				) ||
					(event.type === 'mousedown' && event.target.closest('[data-album-draggable]')))
			)
				return false;
			return true;
		},
	};
	const config = { options, plugins: [] };

	function followSwipe(instance: EmblaCarouselType) {
		if (gesture !== 'dragging') return;

		const lastIndex = destinations.length - 1;
		const nearest = Math.round(instance.scrollProgress() * lastIndex);
		dragIndex = Math.max(0, Math.min(lastIndex, nearest));
	}

	function finishSwipe(instance: EmblaCarouselType) {
		if (gesture !== 'dragging') return;

		selectedIndex = instance.selectedScrollSnap();
		dragIndex = undefined;
		gesture = 'settling';

		// A swipe released on a snap may finish without a settle event.
		if (Math.abs(instance.scrollProgress() - instance.scrollSnapList()[selectedIndex]) < 0.00001) {
			void commitSelection(instance);
		}
	}

	async function commitSelection(instance: EmblaCarouselType) {
		if (gesture !== 'settling') return;
		gesture = 'idle';
		const target = selectedIndex;

		if (target === (navigation?.target ?? routeIndex)) return;
		const request = { target };

		navigation = request;

		try {
			await goto(destinations[target].href, { noScroll: true, keepFocus: true });
		} catch (error) {
			console.error('Could not navigate to library tab', error);
		} finally {
			if (navigation === request) {
				navigation = undefined;

				if (gesture === 'idle' && routeIndex >= 0 && selectedIndex !== routeIndex)
					syncToRoute(instance, routeIndex);
			}
		}
	}

	function initialize(event: CustomEvent<EmblaCarouselType>) {
		api = event.detail;
		api.on('pointerDown', () => (gesture = 'dragging'))
			.on('scroll', followSwipe)
			.on('pointerUp', finishSwipe)
			.on('settle', commitSelection)
			.on('reInit', syncAfterResize);
	}

	function positionTab(instance: EmblaCarouselType, tab: number) {
		selectedIndex = tab;
		if (instance.selectedScrollSnap() !== tab) instance.scrollTo(tab, true);
	}

	function syncToRoute(instance: EmblaCarouselType | undefined, tab: number) {
		gesture = 'idle';
		dragIndex = undefined;
		if (instance && tab >= 0) positionTab(instance, tab);
	}

	function syncAfterResize(instance: EmblaCarouselType) {
		if (routeIndex < 0) return;

		if (gesture === 'settling') {
			positionTab(instance, selectedIndex);
			void commitSelection(instance);
		} else {
			syncToRoute(instance, navigation ? selectedIndex : routeIndex);
		}
	}

	beforeNavigate(({ type, to }) => {
		if (type === 'goto') return;

		navigation = undefined;
		syncToRoute(api, tabIndex(to?.url.pathname ?? ''));
	});

	$effect(() => {
		const current = routeIndex;
		if (!api || current < 0 || navigation || gesture !== 'idle') return;

		syncToRoute(api, current);
	});

	$effect(() => {
		onpreview(previewHref);
	});
	$effect(() => () => onpreview(undefined));
</script>

<svelte:head><title>{destinations[routeIndex]?.label ?? 'Better Music'} · Better Music</title></svelte:head>

<div
	data-library-pager
	class="min-h-0 flex-1 touch-pan-y touch-pinch-zoom overflow-hidden overscroll-x-none"
	use:emblaCarouselSvelte={config}
	onemblaInit={initialize}
>
	<div class="flex h-full touch-pan-y touch-pinch-zoom will-change-transform">
		{#each destinations as { href, label } (href)}
			<LibraryTabContent {href} {label} {positions} active={href === selectedHref} bind:query={queries[href]} />
		{/each}
	</div>
</div>

{#if selectedHref === '/artists'}
	<CreateFab type="artist" />
{:else if selectedHref === '/'}
	<CreateFab type="album" />
{:else if showAlbumCreate}
	<CreateFab type="album" />
{/if}
