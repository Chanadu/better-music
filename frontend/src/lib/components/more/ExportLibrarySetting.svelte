<script lang="ts">
	import { Upload } from '@lucide/svelte';
	import { ApiError } from '$lib/scripts/api';
	import { getCurrentUserId } from '$lib/scripts/auth';
	import { database } from '$lib/scripts/database';
	import { downloadLibraryExport, shareLibraryExport } from '$lib/scripts/library-export';
	import { getLibraryNotice } from '$lib/scripts/library-notice';

	let exporting = $state(false);
	const notify = getLibraryNotice();
	let dismissNotice: (() => void) | undefined;

	async function exportLibrary() {
		if (exporting) return;

		exporting = true;
		dismissNotice?.();

		try {
			// Open the share sheet during the tap, before any asynchronous storage reads.
			const sharing =
				$database && matchMedia('(width < 64rem)').matches ? shareLibraryExport($database) : undefined;
			const filename = await (sharing ?? downloadLibraryExport());
			dismissNotice = notify({
				kind: 'success',
				title: sharing ? 'Library exported' : 'Library downloaded',
				detail: filename,
				pathname: '/more',
			});
		} catch (value) {
			if (value instanceof DOMException && value.name === 'AbortError') return;
			if ((value instanceof ApiError && value.status === 401) || getCurrentUserId() === null) {
				location.assign('/login');
				return;
			}

			console.error('Failed to export library', value);
			dismissNotice = notify({
				kind: 'error',
				title: 'Export unavailable',
				detail: value instanceof Error ? value.message : 'Please try again.',
				pathname: '/more',
			});
		} finally {
			exporting = false;
		}
	}
</script>

<div class="min-w-0">
	<button
		type="button"
		class="more-inline-action min-h-11 w-full gap-2 leading-tight"
		disabled={exporting}
		onclick={exportLibrary}
	>
		<Upload size={16} class="shrink-0" aria-hidden="true" />
		<span>{exporting ? 'Preparing…' : 'Export library'}</span>
	</button>
</div>
