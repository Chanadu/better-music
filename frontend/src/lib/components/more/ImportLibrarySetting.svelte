<script lang="ts">
	import { Download, FileJson, FolderOpen, ShieldCheck, TriangleAlert } from '@lucide/svelte';
	import ModalShell from '$lib/components/common/ModalShell.svelte';
	import { sessionGuard } from '$lib/scripts/auth';
	import { database, getDatabaseData } from '$lib/scripts/database';
	import {
		importLibrary,
		parseLibraryImport,
		previewLibraryImport,
		type ImportedLibrary,
	} from '$lib/scripts/library-import';
	import { getLibraryNotice } from '$lib/scripts/library-notice';

	const notify = getLibraryNotice();
	let dialog = $state<HTMLDialogElement>();
	let selected = $state.raw<{
		fileName: string;
		source: ImportedLibrary;
		checkSession: () => void;
	}>();
	const titleId = $props.id();
	let fileInput: HTMLInputElement;
	let importing = $state(false);
	let importError = $state('');
	let feedback = $state<{ message: string; error?: boolean }>();
	const preview = $derived(selected && $database ? previewLibraryImport(selected.source, $database) : undefined);

	function reportError(value: unknown) {
		feedback = {
			message: value instanceof Error ? value.message : 'Could not import your library. Please try again.',
			error: true,
		};
	}

	async function reviewFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file || importing) {
			return;
		}

		importing = true;
		feedback = undefined;

		try {
			if (file.size > 20 * 1024 * 1024) {
				throw new Error('Choose a JSON file smaller than 20 MB.');
			}

			const checkSession = sessionGuard();
			const source = parseLibraryImport(await file.text());
			if (!(await getDatabaseData())) throw new Error('Sign in and load your library before importing.');
			checkSession();
			selected = { fileName: file.name, source, checkSession };
			dialog?.showModal();
		} catch (value) {
			reportError(value);
		} finally {
			importing = false;
			input.value = '';
		}
	}
	async function confirmImport() {
		if (!selected || importing) return;
		const { source, checkSession } = selected;
		importing = true;
		importError = '';

		try {
			checkSession();
			const result = await importLibrary(source);
			feedback = {
				message: `Added: ${result.added}. Overwritten: ${result.updated}. Changes are saved on this device and queued for sync.`,
			};
			dialog?.close();
			notify({ kind: 'success', title: 'Library imported', pathname: '/more' });
		} catch (value) {
			importError = value instanceof Error ? value.message : 'Could not import your library. Please try again.';
		} finally {
			importing = false;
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
		onchange={reviewFile}
		disabled={importing}
	/>
	<button
		type="button"
		class="more-inline-action min-h-11 w-full gap-2 leading-tight"
		disabled={importing}
		onclick={() => dialog?.showModal()}
	>
		<Download size={16} class="shrink-0" aria-hidden="true" />
		<span>{importing ? 'Importing…' : 'Import library'}</span>
	</button>
	{#if feedback}
		<p
			class="mt-2 text-sm wrap-anywhere text-(--more-muted)"
			class:text-error={feedback.error}
			role={feedback.error ? 'alert' : 'status'}
		>
			{feedback.message}
		</p>
	{/if}
</div>

<ModalShell
	bind:dialog
	labelledBy={titleId}
	backdropDisabled={importing}
	onclose={() => {
		if (dialog?.open) return;
		selected = undefined;
		importError = '';
	}}
	layout="sheet"
	class="max-w-md!"
>
	{#if selected}
		<h2 id={titleId} class="text-xl leading-tight font-semibold tracking-tight">Review import</h2>
		<div class="mt-4 flex items-center gap-3 rounded-xl bg-(--bm-secondary)/50 p-3">
			<FileJson size={21} class="shrink-0 text-(--bm-primary)" aria-hidden="true" />
			<div class="min-w-0">
				<p class="text-sm font-semibold wrap-anywhere">{selected.fileName}</p>
				<p class="mt-0.5 text-xs text-(--bm-text-muted)">
					{selected.source.artists.length} artists · {selected.source.albums.length} albums
				</p>
			</div>
		</div>
		<p class="mt-4 text-sm leading-relaxed text-(--bm-text-muted)">
			Matching records will be overwritten with the file’s details.
		</p>
		{#if preview}
			<dl class="mt-3 grid grid-cols-2 gap-3 text-sm">
				<div class="rounded-lg bg-(--bm-secondary)/50 p-3">
					<dt class="text-(--bm-text-muted)">To add</dt>
					<dd class="mt-0.5 font-semibold tabular-nums">{preview.added}</dd>
				</div>
				<div class="rounded-lg bg-(--bm-secondary)/50 p-3">
					<dt class="text-(--bm-text-muted)">To overwrite</dt>
					<dd class="mt-0.5 font-semibold tabular-nums">{preview.updated}</dd>
				</div>
			</dl>
		{/if}
		{#if selected.source.convertsLegacyRatings}
			<div class="bg-warning/10 mt-4 rounded-lg p-3 text-sm">
				<p class="text-warning font-semibold">10-point ratings will be converted</p>
			</div>
		{/if}
	{:else}
		<div class="bg-warning/12 text-warning mb-4 grid size-10 place-items-center rounded-xl" aria-hidden="true">
			<TriangleAlert size={21} />
		</div>
		<h2 id={titleId} class="text-xl leading-tight font-semibold tracking-tight">
			Overwrite matching library records?
		</h2>
		<div class="mt-3 space-y-2.5 text-sm leading-relaxed text-(--bm-text-muted)">
			<p>Import overwrites matching artists by name and albums by title and artist.</p>
			<p>Records outside the file stay in your library.</p>
		</div>
		<div class="mt-4 flex items-start gap-2.5 rounded-lg bg-(--bm-secondary)/50 px-3 py-2.5 text-sm leading-snug">
			<ShieldCheck size={17} class="mt-0.5 shrink-0 text-(--bm-primary)" aria-hidden="true" />
			<p>Export your library first to keep a backup.</p>
		</div>
	{/if}
	{#if importError}
		<p role="alert" class="mt-4 rounded-lg bg-(--bm-danger)/10 p-3 text-sm wrap-anywhere text-(--bm-danger)">
			{importError}
		</p>
	{/if}
	<div class="mt-5 flex flex-wrap justify-end gap-2">
		<button
			type="button"
			class="library-dialog-button bg-(--bm-secondary) hover:brightness-110"
			disabled={importing}
			onclick={() => dialog?.close()}>Cancel</button
		>
		{#if selected}
			<button
				type="button"
				class="library-dialog-button bg-(--bm-danger) text-(--bm-danger-text) hover:brightness-95"
				disabled={importing}
				onclick={confirmImport}
			>
				{importing ? 'Importing…'
				: importError ? 'Retry import'
				: 'Import and overwrite'}
			</button>
		{:else}
			<button
				type="button"
				class="library-dialog-button bg-(--bm-primary) text-(--bm-primary-text) hover:brightness-95"
				onclick={() => {
					dialog?.close();
					fileInput.click();
				}}
			>
				<FolderOpen size={16} aria-hidden="true" />
				Choose file
			</button>
		{/if}
	</div>
</ModalShell>
