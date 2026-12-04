import { preloadCode } from '$app/navigation';
import { onMount, tick } from 'svelte';
import { get } from 'svelte/store';
import { registerSW } from 'virtual:pwa-register';
import { appSettings } from './app-settings.svelte';
import { initializeAuthentication, hasRemoteSession, hasStoredSession, subscribeSessionChanges } from './auth';
import { getDatabaseData, markOffline, markSyncError, refreshDatabaseSafely, storageProblem } from './database';

export function createLibraryStartup(isAuthPage: () => boolean) {
	let ready = $state(false);

	async function preloadLibraryPages() {
		if (!navigator.onLine || isAuthPage()) return;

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
			if (!isAuthPage()) location.assign(hasStoredSession() ? '/' : '/login');
		});

		appSettings.load();
		void preloadLibraryPages();

		const focus = () => {
			if (ready && !isAuthPage() && hasStoredSession()) void refreshDatabaseSafely();
		};

		const visibility = () => {
			if (document.visibilityState === 'visible') focus();
		};

		const reconnect = () => {
			void preloadLibraryPages();
			focus();
		};

		async function start() {
			initializeAuthentication();
			if (isAuthPage()) {
				ready = true;
				return;
			}

			document.addEventListener('visibilitychange', visibility);
			window.addEventListener('focus', focus);
			window.addEventListener('online', reconnect);
			window.addEventListener('offline', markOffline);

			const cached = await getDatabaseData();

			if (cached && hasStoredSession()) ready = true;
			const authenticated = navigator.onLine && (await hasRemoteSession());

			if (!authenticated && (!cached || !hasStoredSession()) && !get(storageProblem)) {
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
		}

		void start();

		return () => {
			unsubscribeSession();
			document.removeEventListener('visibilitychange', visibility);
			window.removeEventListener('focus', focus);
			window.removeEventListener('online', reconnect);
			window.removeEventListener('offline', markOffline);
		};
	});

	return {
		get ready() {
			return ready;
		},
	};
}
