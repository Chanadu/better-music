<script lang="ts">
	import { ChevronRight, RefreshCw, X } from '@lucide/svelte';
	import { online } from 'svelte/reactivity/window';
	import SpotifyIcon from '../icons/SpotifyIcon.svelte';

	let {
		linked = false,
		editing = false,
		refreshing = false,
		refreshed = false,
		onsearch,
		onrefresh,
		onclear,
	}: {
		linked?: boolean;
		editing?: boolean;
		refreshing?: boolean;
		refreshed?: boolean;
		onsearch: () => void;
		onrefresh?: () => void;
		onclear?: () => void;
	} = $props();

	const unavailable = $derived(refreshing || online.current === false);
</script>

<div class="divide-y divide-(--bm-border) border-y border-(--bm-border)">
	<button type="button" class="library-menu-item px-1 disabled:opacity-55" disabled={unavailable} onclick={onsearch}>
		<SpotifyIcon class="size-5 shrink-0 text-(--bm-primary)" branded={false} />
		<span class="grow"
			>{linked ? 'Change Spotify'
			: editing ? 'Link Spotify'
			: 'Search Spotify'}</span
		>
		<ChevronRight size={16} class="shrink-0 text-(--bm-text-muted)" aria-hidden="true" />
	</button>
	{#if linked && onrefresh}
		<button
			type="button"
			class="library-menu-item px-1 disabled:opacity-55"
			disabled={unavailable}
			onclick={onrefresh}
		>
			<RefreshCw
				size={17}
				class={['shrink-0 text-(--bm-primary)', refreshing && 'motion-safe:animate-spin']}
				aria-hidden="true"
			/>
			<span role={refreshed ? 'status' : undefined}
				>{refreshing ? 'Refreshing from Spotify…'
				: refreshed ? 'Updated · Save to apply'
				: 'Refresh from Spotify'}</span
			>
		</button>
	{/if}
	{#if linked && onclear}
		<button type="button" class="library-menu-item px-1 text-(--bm-text-muted)" onclick={onclear}>
			<X size={17} class="shrink-0" aria-hidden="true" />
			Clear Spotify selection
		</button>
	{/if}
</div>
