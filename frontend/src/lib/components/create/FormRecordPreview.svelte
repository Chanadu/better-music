<script lang="ts">
	import MediaThumbnail from '../common/MediaThumbnail.svelte';

	let { title, artist, coverUrl }: { title: string; artist?: string; coverUrl?: string } = $props();
</script>

<div class="flex items-center gap-3">
	<MediaThumbnail variant="result" imageUrl={coverUrl} label={title} />
	<div class="min-w-0 text-sm">
		<p class="font-semibold wrap-anywhere">{title}</p>
		{#if artist}<p class="wrap-anywhere text-(--bm-text-muted)">{artist}</p>{/if}
	</div>
</div>
