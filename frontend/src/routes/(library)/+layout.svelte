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
{/if}
