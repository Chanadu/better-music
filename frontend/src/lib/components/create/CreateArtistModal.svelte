<script lang="ts">
	import { getLibraryNotice } from '$lib/scripts/library-notice';
	import { isLibraryName } from '$lib/scripts/library-validation';
	import { online } from 'svelte/reactivity/window';
	import ManualArtistForm from './ManualArtistForm.svelte';
	import FormModalShell from './FormModalShell.svelte';
	import SpotifySearch from './SpotifySearch.svelte';
	import SpotifyFormActions from './SpotifyFormActions.svelte';
	import FormRecordPreview from './FormRecordPreview.svelte';
	import { artistsLibrary } from '$lib/scripts/database';
	import { markArtistAsNew } from '$lib/scripts/newly-added';
	import type { SpotifyRow as Row } from '$lib/scripts/types';

	let { dialog = $bindable() }: { dialog?: HTMLDialogElement } = $props();

	const notify = getLibraryNotice();
	let searching = $state(false);
	let linked = $state<Row>();
	let name = $state('');
	let selected = $state<Row | undefined>();
	let error = $state('');
	let saving = $state(false);

	$effect(() => {
		if (online.current === false) searching = false;
	});

	let canSave = $derived(!saving && isLibraryName(name));

	function formatError(value: unknown) {
		const text = value instanceof Error ? value.message : 'Failed to save artist';
		return text.charAt(0).toUpperCase() + text.slice(1);
	}

	function reset() {
		searching = false;
		linked = undefined;
		name = '';
		selected = undefined;
		error = '';
	}

	async function save() {
		if (!canSave) return;

		saving = true;
		error = '';

		try {
			const artist = await artistsLibrary.create({
				name: name.trim(),
				cover_url: linked?.imageUrl,
				spotify_id: linked?.id,
			});
			markArtistAsNew(artist.id);
			dialog?.close();
			notify({ kind: 'success', title: 'Artist added', detail: artist.name });
		} catch (e) {
			console.error('Failed to save artist', e);
			error = formatError(e);
		} finally {
			saving = false;
		}
	}
</script>

<FormModalShell
	bind:dialog
	title={searching ? 'Search Spotify' : 'Add artist'}
	saveLabel={searching ? 'Use this artist' : 'Add artist'}
	layout={searching ? 'workflow' : 'sheet'}
	error={searching ? '' : error}
	{saving}
	dirty={Boolean(name || linked)}
	canSave={searching ? Boolean(selected) : canSave}
	onback={searching ? () => (searching = false) : undefined}
	onsave={searching ?
		() => {
			if (!selected) return;
			linked = selected;
			name = selected.name;
			searching = false;
		}
	:	save}
	onclose={reset}
>
	{#if searching}
		<SpotifySearch type="artist" bind:selected onmanual={() => (searching = false)} />
	{:else}
		<div class="grid gap-3.5">
			<ManualArtistForm bind:name />
			{#if linked}
				<FormRecordPreview title={linked.name} coverUrl={linked.imageUrl} />
			{/if}
			<SpotifyFormActions
				linked={Boolean(linked)}
				onclear={() => (linked = undefined)}
				onsearch={() => {
					selected = linked;
					searching = true;
				}}
			/>
		</div>
	{/if}
</FormModalShell>
