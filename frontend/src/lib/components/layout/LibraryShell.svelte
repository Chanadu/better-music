<script lang="ts">
	import type { Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { database, needsInitialLibrarySync } from '$lib/scripts/database';
	import { setLibraryNotice, type LibraryNotice } from '$lib/scripts/library-notice';
	import { tabIndex, type TabHref } from '$lib/scripts/library-navigation';
	import type { LibraryScrollPositions } from '$lib/scripts/library-scroll';
	import LibraryPager from './LibraryPager.svelte';
	import LibrarySyncNotice from './LibrarySyncNotice.svelte';
	import StorageErrorAlert from '$lib/components/common/StorageErrorAlert.svelte';
	import LibraryNavigation from '$lib/components/navigation/LibraryNavigation.svelte';
	import LibraryToast from '$lib/components/common/LibraryToast.svelte';

	let {
		children,
		storageError,
		onStorageRetry,
	}: {
		children: Snippet;
		storageError: string | null;
		onStorageRetry: () => Promise<unknown>;
	} = $props();
	const desktop = new MediaQuery('(min-width: 64rem)');
	let notice = $state.raw<LibraryNotice>();
	setLibraryNotice((next) => {
		if (!next.pathname || next.pathname === page.url.pathname) notice = next;
		return () => {
			if (notice === next) notice = undefined;
		};
	});

	afterNavigate(() => {
		if (notice?.pathname && notice.pathname !== page.url.pathname) notice = undefined;
	});

	let holdLibraryPage = $derived($needsInitialLibrarySync && page.url.pathname !== '/more');
	let usePager = $derived(!desktop.current && !$needsInitialLibrarySync && tabIndex(page.url.pathname) >= 0);
	let dockPreview = $state<TabHref>();
	const positions: LibraryScrollPositions = {};
	let queries = $state<Record<TabHref, string>>({
		'/': '',
		'/albums': '',
		'/artists': '',
		'/listen': '',
		'/more': '',
	});

	function suppressNavigationCallouts(node: HTMLElement) {
		function handleContextMenu(event: MouseEvent) {
			if (!(event instanceof PointerEvent) || event.pointerType !== 'touch' || !(event.target instanceof Element))
				return;

			const link = event.target.closest<HTMLAnchorElement>('a[href]');

			if (
				link?.origin === window.location.origin &&
				!link.matches('[download], [target], [data-sveltekit-reload]')
			)
				event.preventDefault();
		}

		node.addEventListener('contextmenu', handleContextMenu);

		return () => node.removeEventListener('contextmenu', handleContextMenu);
	}
</script>

<svelte:window
	onoffline={() => {
		if ($database && (!notice || notice.kind === 'info'))
			notice = { kind: 'info', title: 'You’re offline', detail: 'Showing your saved library' };
	}}
	ononline={() => {
		if (notice?.kind === 'info') notice = undefined;
	}}
/>

<div
	data-library-shell
	data-ui-theme="slate-glacier"
	{@attach suppressNavigationCallouts}
	class={[
		'bg-base-300 min-h-dvh [html[data-theme=bettermusic]_&]:bg-(--bm-canvas)',
		'[--library-bottom-spacing:calc(var(--library-dock-size)+env(safe-area-inset-bottom))] [--library-dock-size:3.75rem] [--library-safe-top:env(safe-area-inset-top,0px)]',
		'lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start lg:[--library-dock-size:0rem]',
	]}
>
	<a
		href="#library-content"
		class="fixed top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] z-31 rounded-md bg-(--bm-primary) px-3 py-2 text-(--bm-primary-text) not-focus:[clip-path:inset(50%)]"
	>
		Skip to content
	</a>
	<LibraryNavigation previewHref={usePager ? dockPreview : undefined} />

	<main
		id="library-content"
		tabindex="-1"
		class={[
			'min-w-0',
			usePager ?
				'flex h-[calc(100dvh-var(--library-bottom-spacing))] min-h-0 flex-col overflow-hidden'
			:	'pt-[calc(0.5rem+var(--library-safe-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(1rem+var(--library-bottom-spacing))] pl-[max(1rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))] lg:pl-8',
		]}
	>
		{#if storageError}
			<div class="my-4">
				<StorageErrorAlert message={storageError} onretry={onStorageRetry} />
			</div>
		{:else}
			<LibrarySyncNotice inPager={usePager} />
		{/if}

		{#if usePager}
			<LibraryPager {positions} bind:queries onpreview={(href) => (dockPreview = href)} />
		{:else if !holdLibraryPage}
			{@render children()}
		{/if}
	</main>

	{#if notice}
		{@const active = notice}
		{#key active}
			<LibraryToast
				notice={active}
				ondismiss={() => {
					if (notice === active) notice = undefined;
				}}
			/>
		{/key}
	{/if}
</div>
