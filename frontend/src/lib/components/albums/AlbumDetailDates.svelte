<script lang="ts">
	import { CalendarDays } from '@lucide/svelte';
	import type { Album } from '$lib/scripts/types';

	let { album }: { album: Album } = $props();

	const dateFormat = new Intl.DateTimeFormat(undefined, {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	});

	function formatDate(value?: string | null) {
		if (!value) return 'Not recorded';
		const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
		return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
	}
</script>

<dl class={['mt-4 grid gap-2.5 tabular-nums sm:mt-6 sm:gap-4', album.listened && 'grid-cols-2']}>
	{@render dateItem('Added', album.created_at, 'text-(--bm-accent)')}
	{#if album.listened}
		{@render dateItem('Listened', album.listened_at, 'text-(--bm-warm-accent)')}
	{/if}
</dl>

{#snippet dateItem(label: string, value: string | null | undefined, tone: string)}
	<div class="library-stat-card bg-(--bm-secondary)/55">
		<dt class="flex items-center gap-1.5 text-xs leading-tight font-medium text-(--bm-text-muted) sm:text-sm">
			<CalendarDays size={15} class={['shrink-0', tone]} aria-hidden="true" />
			{label}
		</dt>
		<dd class="text-base leading-tight font-semibold tracking-tight wrap-anywhere sm:text-lg">
			{formatDate(value)}
		</dd>
	</div>
{/snippet}
