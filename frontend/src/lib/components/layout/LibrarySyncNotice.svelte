<script lang="ts">
	import { CloudOff, RefreshCw } from '@lucide/svelte';
	import { needsInitialLibrarySync, pendingRecords, syncProblems, syncStatus } from '$lib/scripts/database';
	import { libraryDataHref } from '$lib/scripts/library-navigation';

	let { inPager }: { inPager: boolean } = $props();
	let offline = $derived($syncStatus.state === 'offline');
	let paused = $derived($syncStatus.state === 'error' || $syncProblems.length > 0);
	let pending = $derived($pendingRecords.length);
	let message = $derived(
		$needsInitialLibrarySync ?
			offline ? 'Connect to download your library.'
			: paused ? 'Your library couldn’t finish downloading.'
			: 'Downloading your library…'
		: offline ? 'Offline. Changes stay saved on this device.'
		: paused ? 'Sync paused. Changes stay saved on this device.'
		: pending ? `${pending} ${pending === 1 ? 'change saved' : 'changes saved'} on this device, waiting to sync.`
		: '',
	);
	let StatusIcon = $derived(offline ? CloudOff : RefreshCw);
</script>

{#if message}
	<div class={['relative z-10 shrink-0', inPager && 'px-4 pt-[calc(0.5rem+var(--library-safe-top))]']}>
		<div
			class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 rounded-lg bg-(--bm-secondary) px-3 text-sm text-(--bm-text) sm:px-4"
		>
			<p class="flex min-w-0 items-center gap-2 py-2.5" role="status">
				<StatusIcon size={17} class="shrink-0 text-(--bm-accent)" aria-hidden="true" />
				{message}
			</p>
			<a
				href={libraryDataHref}
				class="library-nav-focus inline-flex min-h-11 items-center rounded-md font-semibold text-(--bm-primary) hover:underline"
			>
				Library data
			</a>
		</div>
	</div>
{/if}
