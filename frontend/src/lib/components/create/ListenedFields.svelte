<script lang="ts">
	import FloatingField from '../common/FloatingField.svelte';
	import RatingInput from './RatingInput.svelte';

	let {
		listened = $bindable(false),
		listenedAt = $bindable(''),
		rating = $bindable(null),
		showToggle = true,
	}: { listened?: boolean; listenedAt?: string; rating?: number | null; showToggle?: boolean } = $props();

	function toggleListened() {
		if (!listened || listenedAt) return;
		const date = new Date();
		listenedAt = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
	}
</script>

<div class="grid gap-3">
	{#if showToggle}
		<label
			class="flex min-h-11 cursor-pointer items-center justify-between gap-3 border-t border-(--bm-border) pt-2 text-sm font-semibold"
		>
			Listened
			<span class="relative shrink-0">
				<input
					name="listened"
					type="checkbox"
					role="switch"
					class="peer sr-only"
					bind:checked={listened}
					onchange={toggleListened}
				/>
				<span
					aria-hidden="true"
					class="flex h-6 w-11 items-center rounded-full border border-(--bm-border) bg-(--bm-secondary) p-0.5 peer-checked:border-(--bm-primary) peer-checked:bg-(--bm-primary) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--bm-accent) peer-checked:[&>span]:translate-x-5 peer-checked:[&>span]:bg-(--bm-primary-text)"
				>
					<span
						class="size-4 rounded-full bg-(--bm-text-muted) transition-transform motion-reduce:transition-none"
					></span>
				</span>
			</span>
		</label>
	{/if}
	{#if listened}
		<RatingInput bind:value={rating} />
		<FloatingField label="Listened on">
			<input name="listenedAt" type="date" class="library-field scheme-dark" bind:value={listenedAt} />
		</FloatingField>
	{/if}
</div>
