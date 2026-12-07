<script lang="ts">
	import { Upload } from '@lucide/svelte';
	import { ApiError } from '$lib/scripts/api';
	import { getCurrentUserId } from '$lib/scripts/auth';
	import { downloadLibraryExport } from '$lib/scripts/library-export';

	type ExportState = 'idle' | 'exporting' | 'success' | 'error';

	let exportState = $state<ExportState>('idle');
	let feedback = $state('');

	async function exportLibrary() {
		if (exportState === 'exporting') return;

		exportState = 'exporting';
		feedback = '';

		try {
			const filename = await downloadLibraryExport();
			exportState = 'success';
			feedback = `Downloaded ${filename}`;
		} catch (value) {
			if ((value instanceof ApiError && value.status === 401) || getCurrentUserId() === null) {
				location.assign('/login');
				return;
			}

			console.error('Failed to export library', value);
			exportState = 'error';
			feedback = value instanceof ApiError ? value.message : 'Could not export your library. Please try again.';
		}
	}
</script>

<div class="min-w-0">
	<button
		type="button"
		class="more-inline-action min-h-11 w-full gap-2 leading-tight"
		disabled={exportState === 'exporting'}
		onclick={exportLibrary}
	>
		<Upload size={16} class="shrink-0" aria-hidden="true" />
		<span>{exportState === 'exporting' ? 'Preparing…' : 'Export library'}</span>
	</button>
	{#if feedback}
		<p
			class="mt-2 text-sm wrap-anywhere text-(--more-muted)"
			class:text-error={exportState === 'error'}
			role={exportState === 'error' ? 'alert' : 'status'}
		>
			{feedback}
		</p>
	{/if}
</div>
