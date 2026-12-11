<script lang="ts">
	import { tick } from 'svelte';
	import ModalShell from '$lib/components/common/ModalShell.svelte';
	import SearchBar from '$lib/components/common/SearchBar.svelte';
	import FormRecordPreview from '$lib/components/create/FormRecordPreview.svelte';
	import { createLibrarySearch } from '$lib/scripts/library-search';
	import type { PodiumAlbum, PodiumChange } from '$lib/scripts/album-podium.svelte';

	let {
		items,
		disabled,
		onchoose,
	}: {
		items: PodiumAlbum[];
		disabled: boolean;
		onchoose: (intent: PodiumChange) => void;
	} = $props();

	const titleId = $props.id();
	let dialog = $state<HTMLDialogElement>();
	let input = $state<HTMLInputElement>();
	let rank = $state<number>();
	let query = $state('');
	const search = $derived(createLibrarySearch(items, ['album.title', 'artist']));
	const results = $derived(query.trim() ? search(query.trim()) : items);

	export async function open(spot: number) {
		rank = spot;
		query = '';
		await tick();
		dialog?.showModal();
		input?.focus();
	}

	function choose(albumId: string) {
		if (disabled || rank === undefined) return;
		dialog?.close();
		onchoose({ albumId, rank });
	}
</script>

<ModalShell bind:dialog labelledBy={titleId} layout="sheet" onclose={() => (rank = undefined)}>
	{#if rank !== undefined}
		<div class="mb-4 flex items-center justify-between gap-3">
			<h2 id={titleId} class="text-xl font-semibold">Choose album for spot {rank}</h2>
			<form method="dialog">
				<button class="library-dialog-button bg-(--bm-secondary) hover:brightness-110">Cancel</button>
			</form>
		</div>
		<SearchBar placeholder="Search listened albums" bind:value={query} bind:input />
		<ul class="mt-3 max-h-[min(45dvh,24rem)] divide-y divide-(--bm-border) overflow-y-auto overscroll-contain">
			{#each results as { album, artist } (album.id)}
				<li>
					<button
						type="button"
						class="library-nav-focus w-full cursor-pointer rounded-lg p-2 text-start hover:bg-(--bm-secondary) disabled:cursor-not-allowed disabled:opacity-60"
						{disabled}
						onclick={() => choose(album.id)}
					>
						<FormRecordPreview title={album.title} {artist} coverUrl={album.cover_url ?? undefined} />
					</button>
				</li>
			{/each}
		</ul>
		{#if !results.length}
			<p role="status" class="mt-3 text-sm text-(--bm-text-muted)">
				{query.trim() ? 'No listened albums match your search.' : 'No listened albums yet.'}
			</p>
		{/if}
	{/if}
</ModalShell>
