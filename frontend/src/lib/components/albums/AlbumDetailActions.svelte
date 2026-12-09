<script lang="ts">
	import { Check } from '@lucide/svelte';
	import { Button } from 'flowbite-svelte';
	import RatingStars from '$lib/components/common/RatingStars.svelte';
	import SpotifyLink from '$lib/components/common/SpotifyLink.svelte';
	import type { Album } from '$lib/scripts/types';

	let { album, onmarklistened }: { album: Album; onmarklistened: () => void } = $props();
</script>

<div class="mt-2 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 sm:mt-3">
	{#if !album.listened}
		<Button
			type="button"
			color="alternative"
			class="min-h-11 gap-1.5 bg-(--bm-warm-accent)! px-2.5 text-(--bm-primary-text)! hover:brightness-95 sm:px-3.5 lg:bg-(--bm-primary)!"
			onclick={onmarklistened}
		>
			<Check size={18} aria-hidden="true" />
			Mark as listened
		</Button>
	{:else if typeof album.rating === 'number'}
		<RatingStars rating={album.rating} size={24} class="gap-1.5 sm:gap-2" />
	{:else}
		<span class="text-(--bm-text-muted)">Unrated</span>
	{/if}

	{#if album.spotify_id}
		<SpotifyLink entity="album" id={album.spotify_id} />
	{/if}
</div>
