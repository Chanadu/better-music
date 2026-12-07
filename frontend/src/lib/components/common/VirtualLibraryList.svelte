<script lang="ts" generics="Item">
	import {
		createVirtualizer,
		createWindowVirtualizer,
		defaultRangeExtractor,
		type Range,
	} from '@tanstack/svelte-virtual';
	import { getContext, untrack, type Snippet } from 'svelte';
	import { libraryScrollContext, type LibraryScrollPosition } from '$lib/scripts/library-scroll';

	let {
		items,
		itemKey,
		estimatedRowHeight,
		draggedId,
		row,
	}: {
		items: Item[];
		itemKey: (item: Item) => string;
		estimatedRowHeight: number;
		draggedId?: string;
		row: Snippet<[Item]>;
	} = $props();
	let scrollContainer = $state<HTMLElement | null>(null);
	let scrollMargin = $state(0);
	let width = $state(0);
	let focusedId = $state<string>();
	const position = getContext<LibraryScrollPosition | undefined>(libraryScrollContext);
	const savedMeasurements = position?.measurements;
	let measuredWidth = 0;

	const initialOptions = { count: 0, estimateSize: () => estimatedRowHeight, overscan: 6, enabled: false };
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

		// Content above the list, such as the album podium, can change its scroll offset.
		for (let ancestor: HTMLElement | null = list; ancestor; ancestor = ancestor.parentElement) {
			observer.observe(ancestor);
			if (ancestor === container) break;
		}
		window.addEventListener('resize', updateGeometry);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', updateGeometry);
			if (position) position.measurements = { width, rows: $elementVirtualizer.takeSnapshot() };
		};
	}

	$effect.pre(() => {
		const currentItems = items;
		const focusedIndex =
			focusedId === undefined ? -1 : currentItems.findIndex((item) => itemKey(item) === focusedId);
		const draggedIndex =
			draggedId === undefined ? -1 : currentItems.findIndex((item) => itemKey(item) === draggedId);

		const options = {
			count: currentItems.length,
			getItemKey: (index: number) => itemKey(currentItems[index]),
			rangeExtractor: (range: Range) => {
				const indexes = defaultRangeExtractor(range);
				const keep =
					focusedIndex < 0 ?
						[draggedIndex]
					:	[draggedIndex, focusedIndex - 1, focusedIndex, focusedIndex + 1];
				for (const index of keep) {
					if (index >= 0 && index < range.count && !indexes.includes(index)) indexes.push(index);
				}

				return indexes.sort((a, b) => a - b);
			},
			scrollMargin,
		};

		const inPager = scrollContainer !== null;
		const ready = width > 0;

		untrack(() => {
			$elementVirtualizer.setOptions({
				...options,
				enabled: ready && inPager,
				initialMeasurementsCache: savedMeasurements?.width === width ? savedMeasurements.rows : [],
			});
			$windowVirtualizer.setOptions({ ...options, enabled: ready && !inPager });
		});
	});

	$effect(() => {
		if (width === 0) return;
		const previousWidth = measuredWidth;
		measuredWidth = width;
		if (previousWidth === 0) return;

		untrack(() => {
			const virtualizer = currentVirtualizer();

			virtualizer.measure();

			for (const row of virtualizer.elementsCache.values()) virtualizer.measureElement(row);
		});
	});

	function measureRow(row: HTMLLIElement) {
		untrack(() => currentVirtualizer().measureElement(row));
	}

	function rememberFocusedRow(event: FocusEvent) {
		if (event.target instanceof Element) focusedId = event.target.closest('li')?.dataset.rowId;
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
	onfocusin={rememberFocusedRow}
	onfocusout={clearFocusOnExit}
>
	{#each rows as entry (entry.key)}
		<li
			data-index={entry.index}
			data-row-id={entry.key}
			aria-posinset={entry.index + 1}
			aria-setsize={items.length}
			class="absolute inset-x-0 border-(--bm-text)/15"
			class:border-b={entry.index < items.length - 1}
			style:top={`${entry.start - scrollMargin}px`}
			{@attach measureRow}
		>
			{@render row(items[entry.index])}
		</li>
	{/each}
</ul>
