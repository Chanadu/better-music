<script lang="ts">
	import {
		createVirtualizer,
		createWindowVirtualizer,
		defaultRangeExtractor,
		type Range,
	} from '@tanstack/svelte-virtual';
	import { untrack } from 'svelte';
	import ArtistListItem, { type ArtistListEntry } from './ArtistListItem.svelte';

	let { items }: { items: ArtistListEntry[] } = $props();
	let scrollContainer = $state<HTMLElement | null>(null);
	let scrollMargin = $state(0);
	let width = $state(0);
	let focusedId = $state<string>();

	const initialOptions = { count: 0, estimateSize: () => 80, overscan: 6, enabled: false };
	const elementVirtualizer = createVirtualizer<HTMLElement, HTMLLIElement>({
		...initialOptions,
		getScrollElement: () => scrollContainer,
	});

	const windowVirtualizer = createWindowVirtualizer<HTMLLIElement>(initialOptions);
	const currentVirtualizer = () => (scrollContainer ? $elementVirtualizer : $windowVirtualizer);
	const rows = $derived(currentVirtualizer().getVirtualItems());
	const height = $derived(currentVirtualizer().getTotalSize());

	function observeList(list: HTMLUListElement) {
		const container = list.closest<HTMLElement>('[data-library-scroll]');
		scrollContainer = container;

		function updateGeometry() {
			const top = list.getBoundingClientRect().top;
			const viewportTop = container ? container.getBoundingClientRect().top + container.clientTop : 0;
			const scrollTop = container?.scrollTop ?? window.scrollY;
			scrollMargin = top - viewportTop + scrollTop;

			width = list.clientWidth;
		}

		updateGeometry();

		const observer = new ResizeObserver(updateGeometry);

		if (list.parentElement) observer.observe(list.parentElement);
		if (container) observer.observe(container);
		window.addEventListener('resize', updateGeometry);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', updateGeometry);
		};
	}

	$effect.pre(() => {
		const currentItems = items;
		const focusedIndex =
			focusedId === undefined ? -1 : currentItems.findIndex(({ artist }) => artist.id === focusedId);

		const options = {
			count: currentItems.length,
			getItemKey: (index: number) => currentItems[index].artist.id,
			rangeExtractor: (range: Range) => {
				const indexes = defaultRangeExtractor(range);
				if (focusedIndex >= 0 && !indexes.includes(focusedIndex)) {
					indexes.push(focusedIndex);
					indexes.sort((a, b) => a - b);
				}

				return indexes;
			},
			scrollMargin,
		};

		const inPager = scrollContainer !== null;
		const ready = width > 0;

		untrack(() => {
			$elementVirtualizer.setOptions({ ...options, enabled: ready && inPager });
			$windowVirtualizer.setOptions({ ...options, enabled: ready && !inPager });
		});
	});

	$effect(() => {
		if (width === 0) return;

		untrack(() => {
			const virtualizer = currentVirtualizer();

			virtualizer.measure();

			for (const row of virtualizer.elementsCache.values()) virtualizer.measureElement(row);
		});
	});

	function measureRow(row: HTMLLIElement) {
		untrack(() => currentVirtualizer().measureElement(row));
	}

	function rememberFocusedArtist(event: FocusEvent) {
		if (event.target instanceof Element) focusedId = event.target.closest('li')?.dataset.artistId;
	}

	function clearFocusOnExit(event: FocusEvent & { currentTarget: HTMLUListElement }) {
		if (!event.currentTarget.contains(event.relatedTarget instanceof Node ? event.relatedTarget : null))
			focusedId = undefined;
	}
</script>

<ul
	role="list"
	class="relative border-b border-(--bm-text)/15"
	style:height={`${height}px`}
	{@attach observeList}
	onfocusin={rememberFocusedArtist}
	onfocusout={clearFocusOnExit}
>
	{#each rows as row (row.key)}
		<li
			data-index={row.index}
			data-artist-id={row.key}
			aria-posinset={row.index + 1}
			aria-setsize={items.length}
			class="absolute inset-x-0 border-(--bm-text)/15"
			class:border-b={row.index < items.length - 1}
			style:top={`${row.start - scrollMargin}px`}
			{@attach measureRow}
		>
			<ArtistListItem {...items[row.index]} />
		</li>
	{/each}
</ul>
