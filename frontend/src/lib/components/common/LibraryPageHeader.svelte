<script lang="ts" generics="T extends string">
	import { ArrowDownWideNarrow, Search, X } from '@lucide/svelte';
	import { tick, type Snippet } from 'svelte';
	import LibraryControlTray from './LibraryControlTray.svelte';
	import SearchBar from './SearchBar.svelte';
	import LibrarySortRow, { type SortColumn } from './LibrarySortRow.svelte';

	let {
		query = $bindable(),
		sort = $bindable(),
		reversed = $bindable(),
		title,
		heading = 'h1',
		headingId,
		itemName,
		columns,
		actions,
		relevanceOnSearch = true,
	}: {
		query: string;
		sort: T;
		reversed: boolean;
		title: string;
		heading?: 'h1' | 'h2';
		headingId?: string;
		itemName: string;
		columns: readonly SortColumn<T>[];
		actions?: Snippet;
		relevanceOnSearch?: boolean;
	} = $props();

	const collection = $derived(title.toLowerCase());
	const searchLabel = $derived(`Search ${collection}`);
	const sortingLabel = $derived(`${itemName[0].toUpperCase()}${itemName.slice(1)} sorting`);

	const relevance = $derived(relevanceOnSearch && Boolean(query.trim()));
	let searchOpen = $state(false);
	let sortOpen = $state(false);
	let searchExpanded = $derived(!sortOpen && (searchOpen || Boolean(query)));
	let searchInput = $state<HTMLInputElement>();
	let searchButton = $state<HTMLButtonElement>();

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
</script>

<header data-library-controls class="mb-5 flex items-center gap-2 @min-[44rem]:mb-6 @min-[44rem]:gap-3">
	<div class="relative flex min-h-11 min-w-0 flex-1 items-center @min-[44rem]:gap-3">
		<svelte:element
			this={heading}
			id={headingId}
			class={[
				'font-semibold tracking-tight transition-opacity duration-200 motion-reduce:transition-none @min-[44rem]:me-auto @min-[44rem]:opacity-100',
				heading === 'h1' ? 'text-3xl lg:text-4xl' : 'text-xl sm:text-2xl',
				(searchExpanded || sortOpen) && 'opacity-0',
			]}
		>
			{title}
		</svelte:element>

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

		<div class="hidden w-64 @min-[44rem]:block">
			<SearchBar placeholder={searchLabel} bind:value={query} onescape={closeSearch} />
		</div>

		{#if !relevance}
			<LibraryControlTray
				bind:open={sortOpen}
				openLabel={`Sort ${collection}`}
				closeLabel={`Close ${itemName} sorting`}
				class={['@min-[44rem]:hidden', sortOpen ? 'w-[calc(100%-3rem)]' : 'w-11'].join(' ')}
			>
				{#snippet trigger()}
					<ArrowDownWideNarrow size={23} />
				{/snippet}
				{#snippet children(onEscape)}
					<LibrarySortRow {columns} label={sortingLabel} bind:sort bind:reversed onkeydown={onEscape} />
				{/snippet}
			</LibraryControlTray>
		{/if}
	</div>

	{@render actions?.()}
</header>

{#if relevance}
	<p role="status" class="-mt-2 mb-3 text-sm text-(--bm-text-muted)">
		Sorted by <strong class="font-semibold">Relevance</strong>
	</p>
{/if}
