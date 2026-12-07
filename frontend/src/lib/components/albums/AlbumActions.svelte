<script lang="ts">
	import { Check, Shuffle } from '@lucide/svelte';
	import { Button } from 'flowbite-svelte';
	import type { ComponentProps } from 'svelte';
	import SpotifyIcon from '../icons/SpotifyIcon.svelte';

	let {
		compact = false,
		canShuffle,
		canMarkListened,
		spotifyId,
		onshuffle,
		onlistened,
	}: {
		compact?: boolean;
		canShuffle: boolean;
		canMarkListened: boolean;
		spotifyId?: string;
		onshuffle: () => void;
		onlistened: () => void;
	} = $props();

	let spotifyUrl = $derived(
		spotifyId ? `https://open.spotify.com/album/${encodeURIComponent(spotifyId)}` : undefined,
	);

	const secondaryButton = {
		size: 'xs',
		color: 'alternative',
		class: 'library-secondary-action min-h-11 gap-1 px-1.5 focus-within:ring-0 focus-visible:ring-2 focus-visible:ring-(--bm-accent)! lg:min-h-9 lg:px-2.5',
	} satisfies ComponentProps<typeof Button>;
</script>

<div
	class={[
		'contents lg:grid lg:gap-2',
		compact ? 'lg:grid-cols-1' : 'lg:col-span-2 lg:row-start-2',
		!compact && (spotifyUrl ? 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)]' : 'lg:grid-cols-2'),
	]}
>
	<Button
		size="sm"
		class="library-primary-action col-span-2 row-start-3 min-h-11 gap-2 lg:col-span-1 lg:row-start-auto lg:min-h-9 lg:px-2"
		onclick={onlistened}
		disabled={!canMarkListened}
	>
		<Check size={16} aria-hidden="true" />
		Mark as listened
	</Button>

	<div
		class={[
			'col-start-2 row-start-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.75rem),1fr))] gap-2 self-end lg:row-start-auto lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:self-auto',
			compact && 'lg:col-start-1',
		]}
	>
		<Button {...secondaryButton} onclick={onshuffle} disabled={!canShuffle}>
			<Shuffle size={16} aria-hidden="true" />
			Shuffle
		</Button>

		{#if spotifyUrl}
			<Button {...secondaryButton} href={spotifyUrl} target="_blank" rel="noopener noreferrer">
				<SpotifyIcon class="size-4" branded={false} />
				Spotify
			</Button>
		{/if}
	</div>
</div>
