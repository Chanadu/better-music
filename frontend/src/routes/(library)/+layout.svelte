<script lang="ts">
	import '../../app.css';
	import { preloadCode } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import { registerSW } from 'virtual:pwa-register';
	import StorageErrorAlert from '$lib/components/common/StorageErrorAlert.svelte';
	import LibraryNavigation from '$lib/components/navigation/LibraryNavigation.svelte';
	import { appSettings } from '$lib/scripts/app-settings.svelte';
	import {
		hasRemoteSession,
		hasStoredSession,
		subscribeSessionChanges,
		initializeAuthentication,
	} from '$lib/scripts/auth';
	import {
		getDatabaseData,
		markOffline,
		markSyncError,
		refreshDatabaseSafely,
		storageProblem,
		retryLocalStorage,
	} from '$lib/scripts/database';

	let { children } = $props();
	let ready = $state(false);
	let authPage = $derived(
		page.url.pathname === '/login' ||
			page.url.pathname === '/create-account' ||
			page.url.pathname === '/forgot-password' ||
			page.url.pathname.startsWith('/auth/'),
	);

	async function preloadLibraryPages() {
		if (!navigator.onLine || authPage) return;

		const results = await Promise.allSettled(
			['/', '/artists', '/albums', '/artist', '/album', '/listen', '/more'].map((path) => preloadCode(path)),
		);
		for (const result of results) {
			if (result.status === 'rejected') console.warn('Could not preload a library page', result.reason);
		}
	}

	onMount(() => {
		if (import.meta.env.MODE !== 'wails') registerSW();
		const unsubscribeSession = subscribeSessionChanges(() => {
			if (!authPage) location.assign(hasStoredSession() ? '/' : '/login');
		});

		appSettings.load();
		void preloadLibraryPages();

		const focus = () => {
			if (ready && !authPage && hasStoredSession()) void refreshDatabaseSafely();
		};
		const visibility = () => {
			if (document.visibilityState === 'visible') focus();
		};
		const reconnect = () => {
			void preloadLibraryPages();
			focus();
		};

		void (async () => {
			initializeAuthentication();
			if (authPage) {
				ready = true;
				return;
			}

			document.addEventListener('visibilitychange', visibility);
			window.addEventListener('focus', focus);
			window.addEventListener('online', reconnect);
			window.addEventListener('offline', markOffline);

			const cached = await getDatabaseData();
			// A session refresh can stall even while the webview reports it is online.
			if (cached && hasStoredSession()) ready = true;
			const authenticated = navigator.onLine && (await hasRemoteSession());

			if (!authenticated && (!cached || !hasStoredSession()) && !$storageProblem) {
				location.assign('/login');
				return;
			}

			if (!authenticated) {
				if (navigator.onLine) markSyncError();
				else markOffline();
			}

			ready = true;
			await tick();
			if (authenticated) void refreshDatabaseSafely();
		})();

		return () => {
			unsubscribeSession();
			document.removeEventListener('visibilitychange', visibility);
			window.removeEventListener('focus', focus);
			window.removeEventListener('online', reconnect);
			window.removeEventListener('offline', markOffline);
		};
	});
</script>

<svelte:head>
	<title>Better Music</title>
</svelte:head>

{#if ready}
	{#if authPage}
		{@render children()}
	{:else}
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
				class="fixed top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] z-31 rounded-md bg-(--bm-action) px-3 py-2 text-(--bm-action-text) not-focus:[clip-path:inset(50%)]"
			>
				Skip to content
			</a>
			<LibraryNavigation />

			<main
				id="library-content"
				tabindex="-1"
				class="min-w-0 pt-[calc(0.5rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(1rem+var(--library-bottom-spacing))] pl-[max(1rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))] lg:pl-8"
			>
				{#if $storageProblem}
					<div class="my-4">
						<StorageErrorAlert message={$storageProblem} onretry={retryLocalStorage} />
					</div>
				{/if}

				{@render children()}
			</main>
		</div>
	{/if}
{/if}
