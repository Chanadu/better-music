<script lang="ts">
	import { page } from '$app/state';
	import { CheckCircle, CircleAlert, Upload } from '@lucide/svelte';
	import { Toast } from 'flowbite-svelte';
	import { ApiError } from '$lib/scripts/api';
	import { getCurrentUserId } from '$lib/scripts/auth';
	import { database } from '$lib/scripts/database';
	import { downloadLibraryExport, shareLibraryExport } from '$lib/scripts/library-export';

	let exporting = $state(false);
	let notice = $state<{ message: string; isError: boolean }>();

	$effect(() => {
		if (!notice) return;
		const timeout = setTimeout(() => (notice = undefined), notice.isError ? 8000 : 4500);
		return () => clearTimeout(timeout);
	});

	async function exportLibrary() {
		if (exporting) return;

		exporting = true;
		notice = undefined;

		try {
			// Open the share sheet during the tap, before any asynchronous storage reads.
			const sharing =
				$database && matchMedia('(width < 64rem)').matches ? shareLibraryExport($database) : undefined;
			const message = sharing ? `Exported ${await sharing}` : `Downloaded ${await downloadLibraryExport()}`;
			notice = { message, isError: false };
		} catch (value) {
			if (value instanceof DOMException && value.name === 'AbortError') return;
			if ((value instanceof ApiError && value.status === 401) || getCurrentUserId() === null) {
				location.assign('/login');
				return;
			}

			console.error('Failed to export library', value);
			notice = {
				message: value instanceof Error ? value.message : 'Could not export your library. Please try again.',
				isError: true,
			};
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

{#if notice && page.url.pathname === '/more'}
	<div
		popover="manual"
		{@attach (node) => node.showPopover()}
		class="pointer-events-none fixed inset-auto inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] mx-auto w-fit max-w-[calc(100%-2rem)] overflow-visible bg-transparent lg:right-6 lg:bottom-6 lg:left-auto"
	>
		<Toast
			dismissable={false}
			role={notice.isError ? 'alert' : 'status'}
			class="w-auto max-w-sm border border-(--bm-text)/25 bg-(--bm-canvas) text-(--bm-text) shadow-lg"
		>
			<div class="flex items-center gap-2 wrap-anywhere">
				{#if notice.isError}
					<CircleAlert size={18} class="text-error shrink-0" aria-hidden="true" />
				{:else}
					<CheckCircle size={18} class="shrink-0 text-(--bm-primary)" aria-hidden="true" />
				{/if}
				<span>{notice.message}</span>
			</div>
		</Toast>
	</div>
{/if}
