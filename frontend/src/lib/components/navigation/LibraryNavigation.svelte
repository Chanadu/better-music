<script module lang="ts">
	import { destinations } from '$lib/scripts/library-navigation';

	export type LibraryNavigationProps = {
		destinations: readonly (typeof destinations)[number][];
		currentPath: string;
		activeHref: string;
	};
</script>

<script lang="ts">
	import { page } from '$app/state';
	import { getActiveHref } from '$lib/scripts/library-navigation';
	import type { TabHref } from '$lib/scripts/library-navigation';
	import LibraryDock from './LibraryDock.svelte';
	import LibrarySidebar from './LibrarySidebar.svelte';

	let { previewHref }: { previewHref?: TabHref } = $props();
	let currentPath = $derived(page.url.pathname);
	let activeHref = $derived(getActiveHref(page.url));
</script>

<LibraryDock {destinations} {currentPath} activeHref={previewHref ?? activeHref} />
<LibrarySidebar {destinations} {currentPath} {activeHref} />
