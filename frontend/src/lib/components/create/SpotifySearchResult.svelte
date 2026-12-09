<script lang="ts">
	import { Check, Circle } from '@lucide/svelte';
	import MediaThumbnail from '../common/MediaThumbnail.svelte';
	import type { SpotifyRow } from '$lib/scripts/types';

	let { row, name, selected = $bindable() }: { row: SpotifyRow; name: string; selected?: SpotifyRow } = $props();
	const active = $derived(selected?.id === row.id);
</script>

<li>
	<label class="block cursor-pointer">
		<input
			type="radio"
			{name}
			class="peer sr-only"
			value={row.id}
			checked={active}
			onchange={() => (selected = row)}
		/>
		<span
			class="flex min-h-15 items-center gap-3 rounded-md px-1.5 py-2 peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-(--bm-accent) hover:bg-(--bm-primary)/8"
		>
			<MediaThumbnail variant="result" imageUrl={row.imageUrl} label={row.name} />
			<span class="min-w-0 grow">
				<span class="block text-sm font-semibold wrap-anywhere">{row.name}</span>
				{#if row.meta}<span class="block text-xs wrap-anywhere text-(--bm-text-muted)">{row.meta}</span>{/if}
			</span>
			{#if active}
				<span
					class="grid size-5 shrink-0 place-items-center rounded-full bg-(--bm-primary) text-(--bm-primary-text)"
				>
					<Check size={14} aria-hidden="true" />
				</span>
			{:else}
				<Circle size={19} class="shrink-0 text-(--bm-text-muted)" aria-hidden="true" />
			{/if}
		</span>
	</label>
</li>
