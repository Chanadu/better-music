<script lang="ts">
	import { Download, TriangleAlert } from '@lucide/svelte';
	import ModalShell from '$lib/components/common/ModalShell.svelte';
	import { importLibraryJson } from '$lib/scripts/library-import';

	let warning = $state<HTMLDialogElement>();
	const warningTitle = $props.id();
	let fileInput: HTMLInputElement;
	let importing = $state(false);
	let error = $state(false);
	let feedback = $state('');

	async function importFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file || importing) {
			return;
		}

		importing = true;
		error = false;
		feedback = '';

		try {
			if (file.size > 20 * 1024 * 1024) {
				throw new Error('Choose a JSON file smaller than 20 MB.');
			}

			const result = await importLibraryJson(await file.text());
			feedback = `Added: ${result.added}. Overwritten: ${result.updated}. Changes are saved on this device and queued for sync.`;
		} catch (value) {
			error = true;
			feedback = 'Could not import your library. Please try again.';

			if (value instanceof Error) {
				feedback = value.message;
			}
		} finally {
			importing = false;
			input.value = '';
		}
	}
</script>

<div class="min-w-0">
	<input
		bind:this={fileInput}
		type="file"
		accept=".json,application/json"
		class="hidden"
		aria-label="Choose library JSON file"
		onchange={importFile}
		disabled={importing}
	/>
	<button
		type="button"
		class="more-inline-action min-h-11 w-full gap-2 leading-tight"
		disabled={importing}
		onclick={() => warning?.showModal()}
	>
		<Download size={16} class="shrink-0" aria-hidden="true" />
		<span>{importing ? 'Importing…' : 'Import library'}</span>
	</button>
	{#if feedback}
		<p
			class="mt-2 text-sm wrap-anywhere text-(--more-muted)"
			class:text-error={error}
			role={error ? 'alert' : 'status'}
		>
			{feedback}
		</p>
	{/if}
</div>

<ModalShell bind:dialog={warning} labelledBy={warningTitle} class="bg-(--bm-canvas) text-(--bm-text)">
	<h2 id={warningTitle} class="flex items-center gap-2 text-lg font-semibold">
		<TriangleAlert size={20} class="text-warning shrink-0" aria-hidden="true" />
		Overwrite matching library records?
	</h2>
	<p class="mt-3 text-sm text-(--bm-text-muted)">
		The import will replace details for artists with the same name and albums with the same title by that artist,
		including ratings, notes, and listening dates. Records outside the file will stay in your library. Export your
		library first if you want a backup.
	</p>
	<div class="mt-6 flex flex-wrap justify-end gap-2">
		<button type="button" class="more-inline-action" onclick={() => warning?.close()}>Cancel</button>
		<button
			type="button"
			class="more-inline-action more-action-danger"
			onclick={() => {
				warning?.close();
				fileInput.click();
			}}
		>
			Choose file
		</button>
	</div>
</ModalShell>
