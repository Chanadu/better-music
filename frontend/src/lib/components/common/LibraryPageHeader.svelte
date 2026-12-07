<script lang="ts" generics="T extends string">
	import { ArrowDownWideNarrow, Search, X } from '@lucide/svelte';
	import { tick, type Snippet } from 'svelte';
	import SearchBar from './SearchBar.svelte';
	import LibrarySortRow, { type SortColumn } from './LibrarySortRow.svelte';

	let {
		query = $bindable(),
		sort = $bindable(),
		reversed = $bindable(),
		title,
		itemName,
		collectionName,
		columns,
		actions,
	}: {
		query: string;
		sort: T;
		reversed: boolean;
		title: string;
		itemName: string;
		collectionName?: string;
		columns: readonly SortColumn<T>[];
		actions?: Snippet;
	} = $props();

	const collection = $derived(collectionName ?? title.toLowerCase());
	const searchLabel = $derived(`Search ${collection}`);
	const sortingLabel = $derived(`${itemName[0].toUpperCase()}${itemName.slice(1)} sorting`);

	let searchOpen = $state(false);
	let sortOpen = $state(false);
	let searchExpanded = $derived(!sortOpen && (searchOpen || Boolean(query)));
	let searchInput = $state<HTMLInputElement>();
	let searchButton = $state<HTMLButtonElement>();
	const sortRowId = $props.id();
	let sortButton = $state<HTMLButtonElement>();
	let sortRow = $state<HTMLDivElement>();

	async function closeSearch() {
		query = '';
		searchOpen = false;

		await tick();
		searchButton?.focus();
	}

	async function openSearch() {
		sortOpen = false;
		searchOpen = true;

		await tick();
		searchInput?.focus();
	}

	async function toggleSort() {
		sortOpen = !sortOpen;

		if (sortOpen) {
			await tick();
			sortRow?.querySelector('button')?.focus();
		} else {
			sortButton?.focus();
		}
	}

	function closeSort() {
		sortOpen = false;
		sortButton?.focus();
	}
</script>

<header data-library-controls class="mb-5 flex items-center gap-2 @min-[44rem]:mb-6 @min-[44rem]:gap-3">
	<div class="relative flex min-h-11 min-w-0 flex-1 items-center @min-[44rem]:justify-between @min-[44rem]:gap-4">
		<h1
			class={[
				'text-3xl font-semibold tracking-tight transition-opacity duration-200 motion-reduce:transition-none lg:text-4xl @min-[44rem]:opacity-100',
				(searchExpanded || sortOpen) && 'opacity-0',
			]}
		>
			{title}
		</h1>

		<div
			class={[
				'absolute inset-y-0 inset-e-13 transition-[width] duration-200 ease-out motion-reduce:transition-none @min-[44rem]:hidden',
				searchExpanded || sortOpen ? 'w-[calc(100%-3.25rem)]' : 'w-11',
			]}
		>
			<div
				inert={!searchExpanded || sortOpen}
				class={[
					'transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none [&_input::-webkit-search-cancel-button]:hidden [&_label]:pr-11',
					searchExpanded ? 'opacity-100' : 'translate-x-2 opacity-0',
				]}
			>
				<SearchBar
					placeholder={searchLabel}
					bind:value={query}
					bind:input={searchInput}
					slate
					onescape={closeSearch}
				/>
			</div>
			<button
				type="button"
				bind:this={searchButton}
				onclick={openSearch}
				aria-expanded={searchExpanded}
				aria-label={`Show ${itemName} search`}
				class={[
					'absolute inset-y-0 inset-s-0 grid size-11 cursor-pointer place-items-center rounded-lg text-(--bm-primary) hover:bg-(--bm-secondary) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent) @min-[44rem]:hidden',
					searchExpanded && 'invisible',
				]}
			>
				<Search size={23} aria-hidden="true" />
			</button>
			<button
				type="button"
				inert={!searchExpanded || sortOpen}
				onclick={closeSearch}
				aria-label={`Close ${itemName} search`}
				class={[
					'absolute inset-y-0 inset-e-0 grid size-11 cursor-pointer place-items-center rounded-lg text-(--bm-primary) transition-[opacity,translate] duration-200 ease-out hover:text-(--bm-text) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent) motion-reduce:transition-none',
					searchExpanded ? 'opacity-100' : 'translate-x-2 opacity-0',
				]}
			>
				<X size={19} aria-hidden="true" />
			</button>
		</div>

		<div
			class={[
				'absolute inset-y-0 inset-e-0 transition-[width] duration-200 ease-out motion-reduce:transition-none @min-[44rem]:hidden',
				sortOpen ? 'w-[calc(100%-2.75rem)]' : 'w-11',
			]}
		>
			<div
				id={sortRowId}
				bind:this={sortRow}
				inert={!sortOpen}
				class={[
					'absolute inset-0 overflow-hidden rounded-lg border-b-2 border-transparent bg-(--bm-secondary) ps-11 transition-opacity duration-200 ease-out focus-within:border-(--bm-accent) motion-reduce:transition-none',
					sortOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
				]}
			>
				<LibrarySortRow {columns} label={sortingLabel} bind:sort bind:reversed onclose={closeSort} />
			</div>
			<button
				type="button"
				bind:this={sortButton}
				aria-label={sortOpen ? `Close ${itemName} sorting` : `Sort ${collection}`}
				aria-expanded={sortOpen}
				aria-controls={sortRowId}
				onclick={toggleSort}
				onkeydown={(event) => {
					if (sortOpen && event.key === 'Escape') closeSort();
				}}
				class="absolute inset-y-0 inset-s-0 grid size-11 place-items-center rounded-lg text-(--bm-primary) hover:text-(--bm-text) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent)"
			>
				<ArrowDownWideNarrow
					size={23}
					aria-hidden="true"
					class={[
						'col-start-1 row-start-1 transition-[opacity,scale] duration-200 motion-reduce:transition-none',
						sortOpen && 'scale-75 opacity-0',
					]}
				/>
				<X
					size={19}
					aria-hidden="true"
					class={[
						'col-start-1 row-start-1 transition-[opacity,scale] duration-200 motion-reduce:transition-none',
						!sortOpen && 'scale-75 opacity-0',
					]}
				/>
			</button>
		</div>

		<div class="hidden w-64 @min-[44rem]:block">
			<SearchBar placeholder={searchLabel} bind:value={query} slate onescape={closeSearch} />
		</div>
	</div>

	{@render actions?.()}
</header>
