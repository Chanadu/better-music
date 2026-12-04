<script lang="ts">
	import NextAlbum from '$lib/components/albums/NextAlbum.svelte';
	import RecentAlbums from '$lib/components/albums/RecentAlbums.svelte';
</script>

<svelte:head><title>Home · Better Music</title></svelte:head>

<div class="mx-auto max-w-6xl space-y-5 bg-(--bm-canvas) py-4 text-(--bm-text) lg:space-y-7 lg:py-6">
	<div class="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
		<NextAlbum />
		<RecentAlbums mode="listened" />
	</div>

	<div class="border-t border-(--bm-text)/15 pt-4 lg:pt-6">
		<RecentAlbums mode="added" />
	</div>
</div>
