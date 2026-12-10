<script lang="ts">
	import { Star } from '@lucide/svelte';

	let { value = $bindable(null) }: { value?: number | null } = $props();
	const id = $props.id();
	const ratings = [1, 2, 3, 4, 5];

	function clearRating(input: HTMLInputElement) {
		input.checked = false;
		value = null;
	}
</script>

<fieldset class="@container min-w-0">
	<legend class="sr-only">Rating</legend>
	<div
		class="grid min-h-13 items-center gap-x-3 rounded-lg bg-(--bm-secondary)/45 px-2 @min-[16rem]:grid-cols-[auto_minmax(0,1fr)] @min-[16rem]:py-1"
	>
		<span aria-hidden="true" class="ps-1 text-sm font-semibold text-(--bm-text)">Rating</span>
		<div class="grid grid-cols-5 @min-[25rem]:ms-auto @min-[25rem]:w-full @min-[25rem]:max-w-xs">
			{#each ratings as rating (rating)}
				<label class="relative cursor-pointer">
					<input
						type="radio"
						name={id}
						class="peer sr-only"
						checked={value === rating}
						aria-label={`${rating} ${rating === 1 ? 'star' : 'stars'}`}
						onclick={(event) => {
							if (value === rating) clearRating(event.currentTarget);
						}}
						onkeydown={(event) => {
							if (event.key === ' ' && (event.repeat || value === rating)) {
								event.preventDefault();
								if (!event.repeat) clearRating(event.currentTarget);
							}
						}}
						onchange={(event) => {
							if (event.currentTarget.checked) value = rating;
						}}
					/>
					<span
						class={[
							'library-nav-focus grid min-h-11 w-full place-items-center rounded-lg peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-(--bm-accent) hover:bg-(--bm-primary)/10',
							value !== null && rating <= value && value <= 5 ?
								'text-(--bm-rating-filled)'
							:	'text-(--bm-text-muted)',
						]}
					>
						<Star
							size={25}
							fill={value !== null && rating <= value && value <= 5 ? 'currentColor' : 'none'}
							aria-hidden="true"
						/>
					</span>
				</label>
			{/each}
		</div>
		{#if value !== null && value > 5}<span class="ps-1 pb-2 text-xs text-(--bm-text-muted) @min-[16rem]:col-span-2"
				>Previous rating {value}/10</span
			>{/if}
	</div>
</fieldset>
