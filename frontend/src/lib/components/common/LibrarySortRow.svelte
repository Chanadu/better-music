<script module lang="ts">
	export type SortColumn<T> = { label: string; value: T; ascending: boolean; shortLabel?: string };
</script>

<script lang="ts" generics="T extends string">
	import { ArrowDown, ArrowUp, ArrowUpDown } from '@lucide/svelte';

	let {
		columns,
		label,
		layout,
		sort = $bindable(),
		reversed = $bindable(),
		onkeydown,
		relevance = false,
	}: {
		columns: readonly SortColumn<T>[];
		label: string;
		layout?: string;
		sort: T;
		reversed: boolean;
		relevance?: boolean;
		onkeydown?: (event: KeyboardEvent) => void;
	} = $props();

	function sortBy(value: T) {
		reversed = sort === value && !reversed;
		sort = value;
	}
</script>

<div
	role="group"
	aria-label={label}
	class={layout ?
		[
			layout,
			'hidden border-b border-(--bm-text)/25 px-1 pb-2 text-sm font-semibold text-(--bm-text-muted) @min-[44rem]:grid',
		]
	:	'grid h-full min-w-0 auto-cols-fr grid-flow-col items-stretch gap-0.5 p-1 @min-[25rem]:gap-1'}
>
	{#each columns as column (column.value)}
		{@const active = sort === column.value}
		{@const ascending = column.ascending !== reversed}
		{#if relevance}
			<span class="flex min-h-9 items-center">{column.label}</span>
		{:else}
			<button
				type="button"
				aria-pressed={active}
				aria-label={active ?
					`Sort by ${column.label}. Currently ${ascending ? 'ascending' : 'descending'}`
				:	`Sort by ${column.label}`}
				class={layout ?
					[
						'flex min-h-9 w-fit cursor-pointer items-center gap-1.5 rounded-sm text-left hover:text-(--bm-primary) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--bm-accent)',
						active && 'text-(--bm-primary)',
					]
				:	[
						'flex min-w-0 cursor-pointer items-center justify-center gap-1 rounded-md text-[0.6875rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent) motion-reduce:transition-none @min-[25rem]:gap-1.5 @min-[25rem]:text-xs',
						active ?
							'bg-(--bm-primary) text-(--bm-primary-text)'
						:	'text-(--bm-text-muted) hover:text-(--bm-text)',
					]}
				onclick={() => sortBy(column.value)}
				{onkeydown}
			>
				<span class={layout ? undefined : 'min-w-0 truncate'}
					>{layout ? column.label : (column.shortLabel ?? column.label)}</span
				>
				{#if active}
					{#if ascending}
						<ArrowUp size={layout ? 14 : 11} class="shrink-0" aria-hidden="true" />
					{:else}
						<ArrowDown size={layout ? 14 : 11} class="shrink-0" aria-hidden="true" />
					{/if}
				{:else if layout}
					<ArrowUpDown size={13} class="opacity-60" aria-hidden="true" />
				{/if}
			</button>
		{/if}
	{/each}
</div>
