<script lang="ts">
	import CreateAlbumModal from './CreateAlbumModal.svelte';
	import CreateArtistModal from './CreateArtistModal.svelte';
	import { tick } from 'svelte';

	let { type }: { type: 'artist' | 'album' } = $props();
	let dialog = $state<HTMLDialogElement>();
	let modalOpen = $state(false);
	let mounted = $state(false);

	async function openModal() {
		mounted = true;
		modalOpen = true;
		await tick();
		dialog?.showModal();
	}
</script>

<div
	data-create-fab
	class="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+var(--library-bottom-spacing))] z-[999] flex justify-end px-4"
	class:hidden={modalOpen}
>
	<button
		type="button"
		class="btn btn-lg btn-circle btn-accent hover-lift pointer-events-auto"
		aria-label={`Create ${type}`}
		onclick={openModal}
	>
		+
	</button>
</div>

{#if mounted}
	{#if type === 'artist'}
		<CreateArtistModal bind:dialog onclose={() => (modalOpen = false)} />
	{:else}
		<CreateAlbumModal bind:dialog onclose={() => (modalOpen = false)} />
	{/if}
{/if}
