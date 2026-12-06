<script lang="ts">
	import { ArrowDown, ArrowUp } from '@lucide/svelte';
	import { historyColumns, selectHistorySort, type HistorySort } from './album-history-sort';

	let {
		sort = $bindable(),
		reversed = $bindable(),
		onclose,
	}: {
		sort: HistorySort | 'added';
		reversed: boolean;
		onclose: () => void;
	} = $props();

	function closeOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape') onclose();
	}
</script>

<div role="group" aria-label="Album sorting" class="grid h-full min-w-0 grid-cols-4 items-stretch gap-px py-1 ps-1">
	{#each historyColumns as column (column.value)}
		{@const active = sort === column.value}
		{@const ascending = column.ascending !== reversed}
		<button
			type="button"
			aria-pressed={active}
			aria-label={active ?
				`Sort by ${column.label}. Currently ${ascending ? 'ascending' : 'descending'}`
			:	`Sort by ${column.label}`}
			class={[
				'flex min-w-0 cursor-pointer items-center justify-center gap-0.5 rounded-md text-[0.6875rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent) motion-reduce:transition-none @min-[25rem]:text-xs',
				active ? 'bg-(--bm-primary) text-(--bm-primary-text)' : 'text-(--bm-text-muted) hover:text-(--bm-text)',
			]}
			onkeydown={closeOnEscape}
			onclick={() => {
				({ sort, reversed } = selectHistorySort(sort, reversed, column.value));
			}}
		>
			<span class="min-w-0 truncate">{column.value === 'listened' ? 'Date' : column.label}</span>
			{#if active}
				{#if ascending}<ArrowUp size={11} class="shrink-0" aria-hidden="true" />{:else}<ArrowDown
						size={11}
						class="shrink-0"
						aria-hidden="true"
					/>{/if}
			{/if}
		</button>
	{/each}
</div>
