<script lang="ts">
	import type { PodiumAlbum, PodiumChange } from '$lib/scripts/album-podium.svelte';
	import AlbumPodiumSpot from './AlbumPodiumSpot.svelte';
	import AlbumPodiumPicker from './AlbumPodiumPicker.svelte';

	let {
		slots,
		items,
		section = $bindable(),
		dragging,
		disabled,
		change,
	}: {
		slots: (PodiumAlbum | undefined)[];
		items: PodiumAlbum[];
		section?: HTMLElement;
		dragging: boolean;
		disabled: boolean;
		change: (intent: PodiumChange) => void;
	} = $props();
	let picker = $state<AlbumPodiumPicker>();
</script>

<section aria-label="Albums podium" class="mx-auto max-w-3xl lg:max-w-4xl" bind:this={section}>
	<ol role="list" class="grid grid-cols-[1fr_1.12fr_1fr] items-end gap-x-1 sm:gap-x-2">
		{#each [2, 1, 3] as rank (rank)}
			<AlbumPodiumSpot
				{rank}
				item={slots[rank - 1]}
				{dragging}
				{disabled}
				{change}
				onpick={(spot) => picker?.open(spot)}
			/>
		{/each}
	</ol>
</section>

<AlbumPodiumPicker bind:this={picker} {items} {disabled} onchoose={change} />
