import { onMount } from 'svelte';
import { ApiError } from './api-fetch';
import { getCurrentUserId, sessionGuard, subscribeSessionChanges } from './auth';
import { getAlbumPodium, saveAlbumPodium, type AlbumPodium } from './generated/api';
import { persistentStorage } from './storage';
import type { Album } from './types';

export type PodiumAlbum = { album: Album; artist?: string };
export type PodiumChange = { albumId: string; rank: number | null };

const emptySlots = ['', '', ''];

export function useAlbumPodium(items: () => PodiumAlbum[]) {
	let saved = $state<AlbumPodium | null>(null);
	let saving = $state(false);
	let loadError = $state(false);
	let saveError = $state('');
	let retryChange = $state<PodiumChange>();

	let controller: AbortController | undefined;
	let cacheKey: string | undefined;
	let loading: Promise<void> | undefined;

	let automatic = $derived(
		items()
			.filter(({ album }) => album.rating != null)
			.sort(
				(a, b) =>
					(b.album.rating ?? 0) - (a.album.rating ?? 0) ||
					(Date.parse(b.album.listened_at ?? '') || 0) - (Date.parse(a.album.listened_at ?? '') || 0) ||
					a.album.id.localeCompare(b.album.id),
			)
			.slice(0, 3),
	);
	const ids = $derived(
		(saved?.custom ? saved.slots : null) ?? emptySlots.map((_, i) => automatic[i]?.album.id ?? ''),
	);
	const byId = $derived(new Map(items().map((item) => [item.album.id, item])));
	const slots = $derived(ids.map((id) => byId.get(id)));

	function remember(value: AlbumPodium) {
		saved = value;
		if (cacheKey) persistentStorage.setJson(cacheKey, value);
	}

	function refresh() {
		if (loading) return loading;
		if (!controller || controller.signal.aborted || saving) return;

		const { signal } = controller;
		loading = (async () => {
			try {
				const latest = await getAlbumPodium({ signal, cache: 'no-store' });
				if (!signal.aborted && !saving && (!saved || latest.revision >= saved.revision)) remember(latest);
				loadError = false;
			} catch {
				if (!signal.aborted && !saved) loadError = true;
			} finally {
				loading = undefined;
			}
		})();
		return loading;
	}

	onMount(() => {
		const userId = getCurrentUserId();
		if (!userId) return;

		cacheKey = `bettermusic:album-podium:${userId}`;
		const cached = persistentStorage.getJson<AlbumPodium>(cacheKey);
		if (cached && Number.isInteger(cached.revision) && Array.isArray(cached.slots) && cached.slots.length === 3)
			saved = cached;

		controller = new AbortController();
		const checkSession = sessionGuard();
		const unsubscribe = subscribeSessionChanges(() => {
			try {
				checkSession();
			} catch {
				controller?.abort();
				saved = null;
				saveError = '';
				loadError = false;
			}
		});
		const refreshVisible = () => {
			if (!document.hidden) void refresh();
		};
		void refresh();
		const timer = window.setInterval(refreshVisible, 30000);
		window.addEventListener('online', refreshVisible);
		document.addEventListener('visibilitychange', refreshVisible);
		return () => {
			unsubscribe();
			controller?.abort();
			window.clearInterval(timer);
			window.removeEventListener('online', refreshVisible);
			document.removeEventListener('visibilitychange', refreshVisible);
		};
	});

	async function change(intent: PodiumChange) {
		if (!saved || !controller || saving) return;

		const next = [...ids];
		const from = next.indexOf(intent.albumId);
		const to = intent.rank === null ? -1 : intent.rank - 1;

		if (from === to || !byId.has(intent.albumId)) {
			saveError = '';
			retryChange = undefined;
			return;
		}

		if (from !== -1) next[from] = slots[to]?.album.id ?? '';
		if (to !== -1) next[to] = intent.albumId;

		saving = true;
		retryChange = undefined;
		try {
			const value = await saveAlbumPodium(
				{ revision: saved.revision, custom: true, slots: next },
				{ signal: controller.signal },
			);
			if (!controller.signal.aborted) {
				remember(value);
				saveError = '';
			}
		} catch (error) {
			if (controller.signal.aborted) return;
			retryChange = intent;
			if (error instanceof ApiError && error.status === 409) {
				saveError = 'Your podium changed on another device. Retry to apply your change to the latest podium.';
			} else {
				saveError =
					error instanceof ApiError ?
						error.message
					:	'Could not save your podium. Check your connection and retry.';
			}
		} finally {
			saving = false;
		}
		if (retryChange) await refresh();
	}

	return {
		get slots() {
			return slots;
		},
		get custom() {
			return saved?.custom ?? false;
		},
		get disabled() {
			return !saved || saving;
		},
		get saving() {
			return saving;
		},
		get loadError() {
			return loadError;
		},
		get saveError() {
			return saveError;
		},
		change,
		async retry() {
			await refresh();
			if (retryChange) await change(retryChange);
		},
	};
}
