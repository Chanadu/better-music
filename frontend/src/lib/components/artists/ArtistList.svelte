<script lang="ts">
	import VirtualLibraryList from '$lib/components/common/VirtualLibraryList.svelte';
	import ArtistListItem, { type ArtistListEntry } from './ArtistListItem.svelte';

	let { items }: { items: ArtistListEntry[] } = $props();
</script>

<VirtualLibraryList {items} itemKey={({ artist }) => artist.id} estimatedRowHeight={80}>
	{#snippet row(item)}
		<ArtistListItem {...item} />
	{/snippet}
</VirtualLibraryList>
