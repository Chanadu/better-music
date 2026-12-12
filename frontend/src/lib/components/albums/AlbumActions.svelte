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

<div class={['grid grid-cols-2 gap-2 lg:flex', compact ? 'lg:flex-col' : 'lg:flex-wrap']}>
	{#if spotifyUrl}
		<Button
			size="sm"
			class="library-primary-action col-span-2 min-h-11 gap-2 lg:min-h-9"
			href={spotifyUrl}
			target="_blank"
			rel="noopener noreferrer"
		>
			<SpotifyIcon class="size-4" branded={false} />
			Open in Spotify
		</Button>
	{/if}
	<Button
		{...secondaryButton}
		class={spotifyUrl ?
			secondaryButton.class
		:	'library-primary-action min-h-11 gap-2 lg:min-h-9 ' + (compact && canShuffle ? '' : 'col-span-2')}
		onclick={onlistened}
		disabled={!canMarkListened}
	>
		<Check size={16} aria-hidden="true" />
		Mark as listened
	</Button>
	{#if canShuffle}
		<Button
			{...secondaryButton}
			class={`${secondaryButton.class} ${spotifyUrl || compact ? '' : 'col-span-2'}`}
			onclick={onshuffle}
		>
			<Shuffle size={16} aria-hidden="true" />
			Shuffle
		</Button>
	{/if}
</div>
