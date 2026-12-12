<script lang="ts">
	import { onDestroy } from 'svelte';
	import SearchBar from '../common/SearchBar.svelte';
	import FloatingField from '../common/FloatingField.svelte';
	import SpotifySearchResult from './SpotifySearchResult.svelte';
	import { spotifyApi } from '$lib/scripts/api';
	import type { SpotifyRow as Row } from '$lib/scripts/types';

	let {
		type,
		selected = $bindable(undefined),
		selectedArtistId = $bindable(''),
		showArtistPicker = true,
		onmanual,
	}: {
		type: 'artist' | 'album';
		selected?: Row;
		selectedArtistId?: string;
		showArtistPicker?: boolean;
		onmanual?: () => void;
	} = $props();

	let query = $state('');
	let rows = $state<Row[]>([]);
	let loading = $state(false);
	let message = $state('Enter a name to search Spotify.');
	let failed = $state(false);
	let timer: ReturnType<typeof setTimeout>;
	let request = 0;
	const radioName = $props.id();
	const resultLimit = 15;

	$effect(() => {
		const credits = selected?.artists ?? [];
		if (!credits.some((artist) => artist.id === selectedArtistId)) {
			selectedArtistId = credits[0]?.id ?? '';
		}
	});

	onDestroy(() => {
		clearTimeout(timer);
		request++;
	});

	async function search(current: string, pending: number) {
		try {
			const results =
				type === 'artist' ?
					((await spotifyApi.searchArtists(current, resultLimit)) ?? []).map((artist) => ({
						id: artist.id,
						name: artist.name,
						imageUrl: artist.images?.[0]?.url,
					}))
				:	((await spotifyApi.searchAlbums(current, resultLimit)) ?? []).map((album) => {
						const releaseYear = album.release_date.split('-')[0];
						const artists = album.artists ?? [];
						return {
							id: album.id,
							name: album.name,
							imageUrl: album.images?.[0]?.url,
							artists,
							releaseYear,
							meta: [artists.map((artist) => artist.name).join(', '), releaseYear]
								.filter(Boolean)
								.join(' · '),
						};
					});
			if (pending !== request) return;
			rows = [...new Map(results.map((row) => [row.id, row])).values()];
			message = rows.length ? '' : `No ${type}s found.`;
		} catch {
			if (pending === request) {
				failed = true;
				message = 'Spotify search failed. Try again or enter the details manually.';
			}
		} finally {
			if (pending === request) loading = false;
		}
	}

	function retry() {
		const current = query.trim();
		if (!current || loading) return;
		failed = false;
		loading = true;
		void search(current, ++request);
	}

	function changed(event: Event) {
		clearTimeout(timer);
		const pending = ++request;
		const current = (event.target as HTMLInputElement).value.trim();
		rows = [];
		selected = undefined;
		selectedArtistId = '';
		failed = false;
		loading = Boolean(current);
		message = current ? '' : 'Enter a name to search Spotify.';
		if (current) timer = setTimeout(() => void search(current, pending), 250);
	}

	const displayRows = $derived(selected && !rows.some((row) => row.id === selected?.id) ? [...rows, selected] : rows);
</script>

<div class="grid gap-3">
	<div oninput={changed} class="[&_input::-webkit-search-cancel-button]:appearance-auto">
		<SearchBar placeholder={`Search Spotify for ${type}s`} bind:value={query} />
	</div>

	<div aria-busy={loading}>
		{#if loading || message}
			<p class="py-2 text-sm text-(--bm-text-muted)" role="status">{loading ? 'Searching Spotify…' : message}</p>
		{/if}
		{#if displayRows.length}
			<ul class="divide-y divide-(--bm-border)">
				{#each displayRows as row (row.id)}
					<SpotifySearchResult {row} name={radioName} bind:selected />
				{/each}
			</ul>
		{/if}
	</div>

	{#if failed || onmanual}
		<div class="flex flex-wrap gap-2">
			{#if failed}
				<button
					type="button"
					class="library-nav-focus min-h-11 cursor-pointer rounded-lg bg-(--bm-secondary) px-3 text-sm font-semibold hover:text-(--bm-primary)"
					onclick={retry}>Retry search</button
				>
			{/if}
			{#if onmanual}
				<button
					type="button"
					class="library-nav-focus min-h-11 cursor-pointer rounded-lg px-3 text-sm font-semibold text-(--bm-primary) hover:underline"
					onclick={onmanual}>Enter manually</button
				>
			{/if}
		</div>
	{/if}

	{#if type === 'album' && showArtistPicker && selected?.artists && selected.artists.length > 1}
		<FloatingField label="Artist credit">
			<select name="selectedArtistId" class="library-field" bind:value={selectedArtistId}>
				{#each selected.artists as artist (artist.id)}
					<option value={artist.id}>{artist.name}</option>
				{/each}
			</select>
		</FloatingField>
	{/if}
</div>
