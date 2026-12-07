<script lang="ts">
	import { listeningPeriods as periods, type ListeningPeriod } from '$lib/scripts/listening-period';
	import { CalendarDays } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import LibraryControlTray from '../common/LibraryControlTray.svelte';

	let { period = $bindable(), children }: { period: ListeningPeriod; children: Snippet } = $props();
	let expanded = $state(false);
	const selected = $derived(periods.findIndex(({ value }) => value === period));
</script>

<div class="relative flex min-h-11 items-center lg:flex-wrap lg:justify-between lg:gap-x-3">
	<div
		class={[
			'transition-opacity duration-200 motion-reduce:transition-none',
			expanded && 'opacity-0 lg:opacity-100',
		]}
	>
		{@render children()}
	</div>
	<LibraryControlTray
		bind:open={expanded}
		openLabel={`Choose listening period, ${periods[selected].label}`}
		closeLabel="Close listening period"
		triggerSide="end"
		class={expanded ? 'w-full lg:hidden' : 'w-28 lg:hidden'}
	>
		{#snippet trigger()}
			<span class={['flex items-center justify-center gap-1.5 text-sm font-semibold', expanded && 'invisible']}>
				<CalendarDays size={16} class="shrink-0" />
				{periods[selected].label}
			</span>
		{/snippet}
		{#snippet children(onEscape)}
			<div
				role="group"
				aria-label="Listening period"
				class="relative isolate grid h-full grid-cols-3 gap-0.5 p-1"
			>
				<div class="pointer-events-none absolute inset-1 -z-10 grid grid-cols-3" aria-hidden="true">
					<span
						class="rounded-md bg-(--bm-primary) transition-transform duration-200 ease-out motion-reduce:transition-none"
						style:transform={`translateX(${selected * 100}%)`}
					></span>
				</div>
				{#each periods as { value, label } (value)}
					<button
						type="button"
						aria-pressed={period === value}
						class={[
							'min-w-0 rounded-md px-0.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent) motion-reduce:transition-none',
							period === value ? 'text-(--bm-primary-text)' : (
								'text-(--bm-text-muted) hover:text-(--bm-text)'
							),
						]}
						onclick={() => (period = value)}
						onkeydown={onEscape}
					>
						{label}
					</button>
				{/each}
			</div>
		{/snippet}
	</LibraryControlTray>
	<div role="group" aria-label="Listening period" class="hidden items-center gap-3 lg:flex">
		{#each periods as { value, label } (value)}
			<button
				type="button"
				aria-pressed={period === value}
				class={[
					'library-nav-focus min-h-10 rounded-sm border-b-2 px-0.5 text-xs font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none',
					period === value ?
						'border-(--bm-primary) text-(--bm-primary)'
					:	'border-transparent text-(--bm-text-muted) hover:text-(--bm-text)',
				]}
				onclick={() => (period = value)}
			>
				{label}
			</button>
		{/each}
	</div>
</div>
