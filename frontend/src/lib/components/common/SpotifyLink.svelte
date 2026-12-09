<script lang="ts">
	import SpotifyIcon from '$lib/components/icons/SpotifyIcon.svelte';

	let { entity, id }: { entity: 'album' | 'artist'; id: string } = $props();
</script>

<a
	href={`https://open.spotify.com/${entity}/${encodeURIComponent(id)}`}
	target="_blank"
	rel="noreferrer"
	aria-label={entity === 'artist' ? 'Open in Spotify' : undefined}
	class="ms-auto inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg font-semibold text-(--bm-primary) hover:text-(--bm-text) max-lg:hover:underline lg:bg-(--bm-primary) lg:px-3.5 lg:text-(--bm-primary-text) lg:hover:text-(--bm-primary-text) lg:hover:brightness-95"
>
	<SpotifyIcon branded={false} class="size-5 max-lg:text-(--bm-accent)" />
	Spotify
</a>
