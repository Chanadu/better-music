<script lang="ts">
	import { CalendarDays, Star, X } from '@lucide/svelte';

	let { rating, periodLabel, onclear }: { rating: number; periodLabel: string; onclear: () => void } = $props();
</script>

<div role="group" aria-label="Album filters" class="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
	<span
		class="inline-flex items-center gap-1.5 rounded-full bg-(--bm-accent)/15 px-4 py-2.5 font-semibold text-(--bm-primary)"
	>
		<Star size={14} class="shrink-0 fill-current" aria-hidden="true" />
		<span class="sr-only">Rating:</span>
		<span>{rating} {rating === 1 ? 'star' : 'stars'}</span>
	</span>
	<span
		class="inline-flex items-center gap-1.5 rounded-full bg-(--bm-secondary)/65 px-4 py-2.5 font-medium text-(--bm-text)"
	>
		<CalendarDays size={14} class="shrink-0 text-(--bm-accent)" aria-hidden="true" />
		<span class="sr-only">Period:</span>
		<span>{periodLabel}</span>
	</span>
	<a
		href="/albums"
		onclick={onclear}
		class="library-nav-focus inline-flex min-h-11 items-center gap-1 rounded-full px-2 font-medium text-(--bm-text-muted) transition-colors hover:bg-(--bm-secondary)/60 hover:text-(--bm-text)"
	>
		<X size={15} class="shrink-0" aria-hidden="true" />
		Clear filters
	</a>
</div>
