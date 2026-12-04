<script module lang="ts">
	import { Disc3, Ellipsis, Headphones, House, UserRound } from '@lucide/svelte';

	const destinations = [
		{ href: '/', label: 'Home', icon: House },
		{ href: '/albums', label: 'Albums', icon: Disc3 },
		{ href: '/artists', label: 'Artists', icon: UserRound },
		{ href: '/listen', label: 'Listen', icon: Headphones },
		{ href: '/more', label: 'More', icon: Ellipsis },
	];

	export type LibraryNavigationProps = {
		destinations: readonly (typeof destinations)[number][];
		currentPath: string;
		activeHref: string;
	};
</script>

<script lang="ts">
	import { page } from '$app/state';
	import { getReturnHref } from '$lib/scripts/navigation';
	import LibraryDock from './LibraryDock.svelte';
	import LibrarySidebar from './LibrarySidebar.svelte';

	let currentPath = $derived(page.url.pathname);
	let activeHref = $derived(getActiveHref(page.url));

	function getActiveHref(url: URL) {
		if (url.pathname === '/artist') return '/artists';
		if (url.pathname !== '/album') return url.pathname;

		const previous = new URL(getReturnHref(url, '/albums'), url.origin).pathname;
		if (previous === '/artist') return '/artists';
		return destinations.some(({ href }) => href === previous) ? previous : '/albums';
	}
</script>

<LibraryDock {destinations} {currentPath} {activeHref} />
<LibrarySidebar {destinations} {currentPath} {activeHref} />
