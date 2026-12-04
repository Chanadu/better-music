<script lang="ts">
	import type { Snippet } from 'svelte';
	import StorageErrorAlert from '$lib/components/common/StorageErrorAlert.svelte';
	import LibraryNavigation from '$lib/components/navigation/LibraryNavigation.svelte';

	let {
		children,
		storageError,
		onStorageRetry,
	}: {
		children: Snippet;
		storageError: string | null;
		onStorageRetry: () => Promise<unknown>;
	} = $props();
</script>

<div
	data-ui-theme="slate-glacier"
	class={[
		'bg-base-300 min-h-dvh [html[data-theme=bettermusic]_&]:bg-(--bm-canvas)',
		'[--library-bottom-spacing:calc(var(--library-dock-size)+env(safe-area-inset-bottom))] [--library-dock-size:3.75rem]',
		'lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start lg:[--library-dock-size:0rem]',
	]}
>
	<a
		href="#library-content"
		class="fixed top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] z-31 rounded-md bg-(--bm-primary) px-3 py-2 text-(--bm-primary-text) not-focus:[clip-path:inset(50%)]"
	>
		Skip to content
	</a>
	<LibraryNavigation />

	<main
		id="library-content"
		tabindex="-1"
		class="min-w-0 pt-[calc(0.5rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(1rem+var(--library-bottom-spacing))] pl-[max(1rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))] lg:pl-8"
	>
		{#if storageError}
			<div class="my-4">
				<StorageErrorAlert message={storageError} onretry={onStorageRetry} />
			</div>
		{/if}

		{@render children()}
	</main>
</div>
