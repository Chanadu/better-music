<script lang="ts">
	import LibrarySortRow from '$lib/components/common/LibrarySortRow.svelte';
	import type { PodiumAlbum } from '$lib/scripts/album-podium.svelte';
	import { queueColumns, type AlbumSort } from './album-sort';
	import AlbumQueueRow, { queueRowLayout } from './AlbumQueueRow.svelte';

	let {
		items,
		sort = $bindable(),
		reversed = $bindable(),
	}: {
		items: PodiumAlbum[];
		sort: AlbumSort;
		reversed: boolean;
	} = $props();
</script>

<LibrarySortRow columns={queueColumns} label="Queue sorting" layout={queueRowLayout} bind:sort bind:reversed />
<hr class="border-t border-(--bm-text)/25 @min-[44rem]:hidden" aria-hidden="true" />
<ul aria-label="Listening queue" role="list" class="divide-y divide-(--bm-text)/15">
	{#each items as { album, artist } (album.id)}
		<AlbumQueueRow {album} {artist} />
	{/each}
</ul>
