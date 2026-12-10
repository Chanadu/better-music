<script lang="ts">
	import '../../app.css';
	import { page } from '$app/state';
	import LibraryShell from '$lib/components/layout/LibraryShell.svelte';
	import { createLibraryStartup } from '$lib/scripts/library-startup.svelte';
	import { retryLocalStorage, storageProblem } from '$lib/scripts/database';

	let { children } = $props();
	let authPage = $derived(
		page.url.pathname === '/login' ||
			page.url.pathname === '/create-account' ||
			page.url.pathname === '/forgot-password' ||
			page.url.pathname.startsWith('/auth/'),
	);
	const startup = createLibraryStartup(() => authPage);
</script>

<svelte:head>
	<title>Better Music</title>
</svelte:head>

{#if startup.ready}
	{#if authPage}
		{@render children()}
	{:else}
		<LibraryShell {children} storageError={$storageProblem} onStorageRetry={retryLocalStorage} />
	{/if}
{:else}
	<main class="grid min-h-dvh place-items-center px-6 text-(--bm-text)">
		<p role="status" class="text-sm text-(--bm-text-muted)">Opening Better Music…</p>
	</main>
{/if}
