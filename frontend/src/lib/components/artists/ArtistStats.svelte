<script lang="ts">
	import { CalendarDays, Disc3, Headphones, ListMusic } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let { albumCount, listenedCount, addedAt }: { albumCount: number; listenedCount: number; addedAt: string } =
		$props();

	const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
	const added = $derived(Date.parse(addedAt));
</script>

<dl class="mt-4 grid grid-cols-2 gap-2.5 tabular-nums sm:mt-6 sm:gap-3" aria-label="Artist stats">
	{#snippet albumCountValue()}{albumCount}{/snippet}
	{@render stat('Albums', Disc3, 'text-(--bm-warm-accent)', albumCountValue)}

	{#snippet listenedCountValue()}{listenedCount}{/snippet}
	{@render stat('Listened', Headphones, 'text-(--bm-accent)', listenedCountValue)}

	{#snippet queueCountValue()}{albumCount - listenedCount}{/snippet}
	{@render stat('In queue', ListMusic, 'text-(--bm-queue-accent)', queueCountValue)}

	{#snippet addedValue()}
		{#if Number.isFinite(added)}
			<time class="text-sm sm:text-base" datetime={addedAt}>{dateFormat.format(added)}</time>
		{:else}
			<span class="text-sm">Not recorded</span>
		{/if}
	{/snippet}
	{@render stat('Added', CalendarDays, 'text-(--bm-accent)', addedValue)}
</dl>

{#snippet stat(label: string, Icon: typeof Disc3, tone: string, value: Snippet)}
	<div class={['library-stat-card justify-start bg-(--bm-secondary)/55 px-1.5 sm:px-2', tone]}>
		<dt
			class="flex items-center justify-center gap-1.5 text-xs leading-tight font-medium text-(--bm-text-muted) sm:text-sm"
		>
			<Icon size={15} class={['shrink-0', tone]} aria-hidden="true" />
			{label}
		</dt>
		<dd class="text-lg leading-tight font-semibold tracking-tight wrap-anywhere sm:text-xl">
			{@render value()}
		</dd>
	</div>
{/snippet}
