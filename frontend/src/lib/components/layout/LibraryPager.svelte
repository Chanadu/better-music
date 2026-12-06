<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import emblaCarouselSvelte from 'embla-carousel-svelte';
	import type { EmblaCarouselType, EmblaOptionsType } from 'embla-carousel';
	import { untrack } from 'svelte';
	import CreateFab from '$lib/components/create/CreateFab.svelte';
	import { database } from '$lib/scripts/database';
	import { destinations, tabIndex, type TabHref } from '$lib/scripts/library-navigation';
	import LibraryTabContent from './LibraryTabContent.svelte';

	let {
		positions,
		queries = $bindable(),
		onpreview,
	}: {
		positions: Partial<Record<TabHref, number>>;
		queries: Record<TabHref, string>;
		onpreview: (href: TabHref | undefined) => void;
	} = $props();
	let index = $derived(tabIndex(page.url.pathname));
	let selectedIndex = $state(untrack(() => Math.max(0, index)));
	let api = $state<EmblaCarouselType>();
	let gesture: 'idle' | 'dragging' | 'settling' = 'idle';
	let navigation: { target: number } | undefined;
	let lastPreview: TabHref | undefined;
	const options: EmblaOptionsType = {
		startIndex: untrack(() => Math.max(0, index)),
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
			// Embla can interrupt an ongoing snap from its current position.
			return true;
		},
	};
	const config = { options, plugins: [] };

	function markSwipe() {
		gesture = 'dragging';
	}

	function previewTab(tab: number) {
		const href = destinations[tab]?.href;
		if (href === lastPreview) return;
		lastPreview = href;
		onpreview(href);
	}

	function followSwipe(instance: EmblaCarouselType) {
		if (gesture !== 'dragging') return;
		// Each page fills exactly one viewport. Only update the dock at a midpoint crossing.
		const nearest = Math.round(instance.scrollProgress() * (destinations.length - 1));
		previewTab(Math.max(0, Math.min(destinations.length - 1, nearest)));
	}

	function finishSwipe(instance: EmblaCarouselType) {
		if (gesture !== 'dragging') return;
		selectedIndex = instance.selectedScrollSnap();
		previewTab(selectedIndex);
		gesture = 'settling';
		// A tap or a drag ending exactly at a snap may have no animation left to settle.
		if (Math.abs(instance.scrollProgress() - instance.scrollSnapList()[selectedIndex]) < 0.00001) {
			void commitSelection(instance);
		}
	}

	async function commitSelection(instance: EmblaCarouselType) {
		if (gesture !== 'settling') return;
		gesture = 'idle';
		const target = selectedIndex;
		if (target === navigation?.target || (!navigation && target === index)) return;
		const request = { target };
		navigation = request;
		try {
			await goto(destinations[target].href, { noScroll: true, keepFocus: true });
		} catch (error) {
			console.error('Could not navigate to library tab', error);
		} finally {
			if (navigation === request) {
				navigation = undefined;
				if (gesture === 'idle' && index >= 0 && selectedIndex !== index) syncToRoute(instance, index);
			}
		}
	}

	function initialize(event: CustomEvent<EmblaCarouselType>) {
		api = event.detail;
		api.on('pointerDown', markSwipe)
			.on('scroll', followSwipe)
			.on('pointerUp', finishSwipe)
			.on('settle', commitSelection)
			.on('reInit', syncAfterResize);
	}

	function syncToRoute(instance: EmblaCarouselType, current: number) {
		gesture = 'idle';
		selectedIndex = current;
		previewTab(current);
		if (instance.selectedScrollSnap() !== current) {
			instance.scrollTo(current, true);
		}
	}

	function syncAfterResize(instance: EmblaCarouselType) {
		if (index < 0) return;
		const commit = gesture === 'settling';
		syncToRoute(instance, navigation || commit ? selectedIndex : index);
		if (commit) {
			gesture = 'settling';
			void commitSelection(instance);
		}
	}

	beforeNavigate(({ type, to }) => {
		// Dock links and Back/Forward take precedence over any in-flight swipe navigation.
		if (type !== 'goto') {
			navigation = undefined;
			gesture = 'idle';
			const target = tabIndex(to?.url.pathname ?? '');
			if (api && target >= 0) syncToRoute(api, target);
		}
	});

	$effect(() => {
		// Route-driven changes jump directly to the loaded tab; only gestures animate.
		const current = index;
		if (!api || current < 0 || navigation || gesture !== 'idle') return;
		syncToRoute(api, current);
	});

	$effect(() => () => onpreview(undefined));
</script>

<svelte:head><title>{destinations[index]?.label ?? 'Better Music'} · Better Music</title></svelte:head>

<div
	data-library-pager
	class="min-h-0 flex-1 touch-pan-y touch-pinch-zoom overflow-hidden overscroll-x-none"
	use:emblaCarouselSvelte={config}
	onemblaInit={initialize}
>
	<div class="flex h-full touch-pan-y touch-pinch-zoom will-change-transform">
		{#each destinations as { href, label }, i (href)}
			<LibraryTabContent {href} {label} {positions} active={i === selectedIndex} bind:query={queries[href]} />
		{/each}
	</div>
</div>

{#if selectedIndex === 2}
	<CreateFab type="artist" />
{:else if selectedIndex === 3 || (selectedIndex === 1 && (!$database || $database.albums.some((album) => album.listened)))}
	<CreateFab type="album" slate={selectedIndex === 1} />
{/if}
