<script lang="ts">
	import { Star } from '@lucide/svelte';

	let {
		rating,
		size = 14,
		decorative = false,
		class: className,
	}: {
		rating: number;
		size?: number;
		decorative?: boolean;
		class?: string;
	} = $props();
</script>

{#if !decorative}
	<span class="sr-only">{rating} out of 5 stars</span>
{/if}
<span class={['flex', className ?? 'gap-0.5']} aria-hidden="true">
	{#each [0, 1, 2, 3, 4] as index (index)}
		{@const fill = rating - index}
		<span class="relative">
			<Star
				{size}
				fill="currentColor"
				strokeWidth={0}
				class={fill >= 1 ? 'text-(--bm-rating-filled)' : 'text-(--bm-text-muted)/35'}
			/>
			{#if fill > 0 && fill < 1}
				<span class="absolute inset-0 overflow-hidden text-(--bm-rating-filled)" style:width={`${fill * 100}%`}>
					<Star {size} fill="currentColor" strokeWidth={0} />
				</span>
			{/if}
		</span>
	{/each}
</span>
