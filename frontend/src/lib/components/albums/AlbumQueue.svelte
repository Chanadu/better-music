<script lang="ts">
	import LibrarySortRow from '$lib/components/common/LibrarySortRow.svelte';
	import type { PodiumAlbum } from '$lib/scripts/album-podium.svelte';
	import { slide } from 'svelte/transition';
	import { queueColumns, type AlbumSort } from './album-sort';
	import AlbumQueueRow, { queueRowLayout } from './AlbumQueueRow.svelte';

	let {
		items,
		motionDuration,
		relevance = false,
		sort = $bindable(),
		reversed = $bindable(),
	}: {
		items: PodiumAlbum[];
		motionDuration: number;
		relevance?: boolean;
		sort: AlbumSort;
		reversed: boolean;
	} = $props();
</script>

{#if items.length}
	<LibrarySortRow
		columns={queueColumns}
		label="Queue sorting"
		{relevance}
		layout={queueRowLayout}
		bind:sort
		bind:reversed
	/>
	<hr class="border-t border-(--bm-text)/25 @min-[44rem]:hidden" aria-hidden="true" />
{/if}
<ul aria-label="Listening queue" role="list" class="peer divide-y divide-(--bm-text)/15 empty:hidden">
	{#each items as { album, artist } (album.id)}
		<li transition:slide={{ duration: motionDuration }}>
			<AlbumQueueRow {album} {artist} />
		</li>
	{/each}
</ul>
