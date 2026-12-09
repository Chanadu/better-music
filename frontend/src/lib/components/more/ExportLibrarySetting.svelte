<script lang="ts">
	import { CircleCheck, Disc3, FileJson, Headphones, ListMusic, Star, Upload, Users } from '@lucide/svelte';
	import ModalShell from '$lib/components/common/ModalShell.svelte';
	import { ApiError } from '$lib/scripts/api';
	import { getCurrentUserId } from '$lib/scripts/auth';
	import { database } from '$lib/scripts/database';
	import { downloadLibraryExport, shareLibraryExport } from '$lib/scripts/library-export';

	const items = [
		{ icon: Disc3, label: 'Albums' },
		{ icon: Users, label: 'Artists' },
		{ icon: Star, label: 'Ratings and notes' },
		{ icon: Headphones, label: 'Listening history' },
		{ icon: ListMusic, label: 'Listening queue' },
	];

	let dialog = $state<HTMLDialogElement>();
	const titleId = $props.id();
	let exporting = $state(false);
	let error = $state('');
	let result = $state<{ filename: string; label: string }>();

	function reset() {
		error = '';
		result = undefined;
	}

	async function exportLibrary() {
		if (exporting) return;

		exporting = true;
		error = '';
		try {
			// Sharing must start during the tap to keep the browser's user activation.
			const sharing =
				$database && matchMedia('(width < 64rem)').matches ? shareLibraryExport($database) : undefined;
			const filename = await (sharing ?? downloadLibraryExport());
			result = { filename, label: sharing ? 'Library exported' : 'Library downloaded' };
		} catch (value) {
			if (value instanceof DOMException && value.name === 'AbortError') return;
			if ((value instanceof ApiError && value.status === 401) || getCurrentUserId() === null) {
				location.assign('/login');
				return;
			}
			error = value instanceof Error ? value.message : 'Could not export the library. Please try again.';
		} finally {
			exporting = false;
		}
	}
</script>

<button
	type="button"
	class="more-inline-action min-h-11 w-full gap-2 leading-tight"
	onclick={() => dialog?.showModal()}
>
	<Upload size={16} class="shrink-0" aria-hidden="true" />
	Export library
</button>

<ModalShell
	bind:dialog
	labelledBy={titleId}
	layout="workflow"
	backdropDisabled={exporting}
	class="sm:max-w-md!"
	onclose={reset}
>
	<div class="flex min-h-full flex-col gap-4">
		<h2 id={titleId} class="text-xl font-semibold tracking-tight">Export library</h2>
		{#if result}
			<div role="status" class="grid grow content-center justify-items-center gap-3 py-6 text-center">
				<CircleCheck size={36} class="text-(--bm-primary)" aria-hidden="true" />
				<p class="text-lg font-semibold">{result.label}</p>
				<p class="flex max-w-full items-center gap-2 rounded-lg bg-(--bm-secondary) p-3 text-sm wrap-anywhere">
					<FileJson size={18} class="shrink-0 text-(--bm-primary)" aria-hidden="true" />
					{result.filename}
				</p>
			</div>
		{:else}
			<div class="grow">
				<p class="text-sm font-medium text-(--bm-text-muted)">Included in your export</p>
				<ul class="mt-2 divide-y divide-(--bm-border)">
					{#each items as item (item.label)}
						<li class="flex min-h-10 items-center gap-3 text-sm">
							<item.icon size={17} class="text-(--bm-primary)" aria-hidden="true" />
							{item.label}
						</li>
					{/each}
				</ul>
				<p class="mt-4 flex justify-between border-t border-(--bm-border) pt-3 text-sm">
					<span class="text-(--bm-text-muted)">File format</span>
					JSON
				</p>
			</div>
			{#if error}
				<p role="alert" class="rounded-lg bg-(--bm-danger)/10 p-3 text-sm wrap-anywhere text-(--bm-danger)">
					{error}
				</p>
			{/if}
		{/if}
		<div class="flex gap-2 border-t border-(--bm-border) pt-4">
			{#if result}
				<button
					type="button"
					class="library-dialog-button w-full bg-(--bm-primary) text-(--bm-primary-text) hover:brightness-95"
					onclick={() => dialog?.close()}>Done</button
				>
			{:else}
				<button
					type="button"
					class="library-dialog-button bg-(--bm-secondary) hover:brightness-110"
					disabled={exporting}
					onclick={() => dialog?.close()}>Cancel</button
				>
				<button
					type="button"
					class="library-dialog-button grow bg-(--bm-primary) text-(--bm-primary-text) hover:brightness-95"
					disabled={exporting}
					onclick={exportLibrary}
				>
					{exporting ? 'Preparing…'
					: error ? 'Retry export'
					: 'Export library'}
				</button>
			{/if}
		</div>
	</div>
</ModalShell>
