<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import CreateAlbumModal from './CreateAlbumModal.svelte';
	import CreateArtistModal from './CreateArtistModal.svelte';
	import { tick } from 'svelte';

	let {
		type,
		inline = false,
		slate = false,
	}: { type: 'artist' | 'album'; inline?: boolean; slate?: boolean } = $props();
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

{#if inline}
	<button
		type="button"
		class="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-(--bm-primary) px-4 text-sm font-semibold text-(--bm-primary-text) hover:bg-(--bm-accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--bm-accent)"
		onclick={openModal}
	>
		<Plus size={18} aria-hidden="true" />
		Add {type}
	</button>
{:else}
	<div
		data-create-fab
		class="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+var(--library-bottom-spacing))] z-999 flex justify-end px-4"
		class:hidden={modalOpen}
	>
		<button
			type="button"
			class={[
				'btn btn-lg btn-circle hover-lift pointer-events-auto cursor-pointer',
				slate ?
					'border-transparent bg-(--bm-primary) text-(--bm-primary-text) hover:bg-(--bm-accent)'
				:	'btn-accent',
			]}
			aria-label={`Create ${type}`}
			onclick={openModal}
		>
			{#if slate}<Plus size={24} aria-hidden="true" />{:else}+{/if}
		</button>
	</div>
{/if}

{#if mounted}
	{#if type === 'artist'}
		<CreateArtistModal bind:dialog onclose={() => (modalOpen = false)} />
	{:else}
		<CreateAlbumModal bind:dialog onclose={() => (modalOpen = false)} />
	{/if}
{/if}
