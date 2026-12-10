<script lang="ts">
	import { page } from '$app/state';
	import { setContext, tick, untrack } from 'svelte';
	import { database } from '$lib/scripts/database';
	import AlbumPage from '$lib/components/albums/AlbumPage.svelte';
	import ArtistsPage from '$lib/components/artists/ArtistsPage.svelte';
	import MorePage from '$lib/components/more/MorePage.svelte';
	import HomePage from './HomePage.svelte';
	import { tabReturnUrlContext } from '$lib/scripts/navigation';
	import type { TabHref } from '$lib/scripts/library-navigation';
	import { libraryScrollContext, type LibraryScrollPositions } from '$lib/scripts/library-scroll';

	let {
		href,
		label,
		positions,
		active,
		query = $bindable(''),
	}: {
		href: TabHref;
		label: string;
		positions: LibraryScrollPositions;
		active: boolean;
		query: string;
	} = $props();
	setContext(
		tabReturnUrlContext,
		untrack(() => new URL(href, page.url.origin)),
	);
	const position = untrack(() => (positions[href] ??= { top: 0 }));
	setContext(libraryScrollContext, position);

	function rememberScroll(node: HTMLElement) {
		const initial = position.top;
		let restored = initial === 0;
		let destroyed = false;
		// Wait until the local library is rendered before restoring a nonzero position.
		const unsubscribe =
			restored ?
				() => {}
			:	database.subscribe(async (data) => {
					if (!data || restored) return;
					await tick();
					if (destroyed || restored) return;
					node.scrollTop = initial;
					restored = true;
					unsubscribe();
				});
		function save() {
			if (restored) position.top = node.scrollTop;
		}
		function reset(event: Event) {
			if (!(event.target instanceof Element)) return;
			const controls = event.target.closest('.navbar, [data-library-controls]');
			const search = event.target.matches('input[type="search"]');
			if (!controls || event.type !== (search ? 'input' : 'change')) return;

			if (href === '/listen') {
				const top = controls.getBoundingClientRect().top - node.getBoundingClientRect().top;
				const padding = Number.parseFloat(getComputedStyle(node).paddingTop);
				if (top < padding) node.scrollTop += top - padding;
			} else {
				node.scrollTop = 0;
			}
		}
		node.addEventListener('scroll', save, { passive: true });
		node.addEventListener('input', reset);
		node.addEventListener('change', reset);
		return {
			destroy() {
				if (node.isConnected) save();
				destroyed = true;
				unsubscribe();
				node.removeEventListener('scroll', save);
				node.removeEventListener('input', reset);
				node.removeEventListener('change', reset);
			},
		};
	}
</script>

<section
	aria-label={label}
	data-library-scroll
	inert={!active}
	use:rememberScroll
	class={[
		'h-full min-w-0 shrink-0 basis-full touch-pan-y touch-pinch-zoom overflow-x-hidden overflow-y-auto overscroll-y-contain pt-[calc(0.5rem+var(--library-safe-top))] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]',
		href !== '/more' && 'pb-20',
	]}
>
	{#if href === '/'}
		<HomePage />
	{:else if href === '/albums'}
		<AlbumPage mode="listened" bind:query showCreate={false} />
	{:else if href === '/artists'}
		<ArtistsPage bind:query showCreate={false} />
	{:else if href === '/listen'}
		<AlbumPage mode="unlistened" bind:query showCreate={false} />
	{:else}
		<MorePage />
	{/if}
</section>
