<script lang="ts">
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import AlbumDetailActions from '$lib/components/albums/AlbumDetailActions.svelte';
	import AlbumDetailDates from '$lib/components/albums/AlbumDetailDates.svelte';
	import DetailHeader from '$lib/components/common/DetailHeader.svelte';
	import LibraryBackLink from '$lib/components/common/LibraryBackLink.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import EditAlbumModal from '$lib/components/albums/EditAlbumModal.svelte';
	import AlbumNotes from '$lib/components/albums/AlbumNotes.svelte';
	import DeleteConfirmationDialog from '$lib/components/common/DeleteConfirmationDialog.svelte';
	import SadFaceIcon from '$lib/components/icons/SadFaceIcon.svelte';
	import { getReturnHref, withReturnTo } from '$lib/scripts/navigation';
	import { destinations } from '$lib/scripts/library-navigation';
	import { database, albumsLibrary, parseEntityId } from '$lib/scripts/database';

	let deleteDialog = $state<HTMLDialogElement>();
	let editModal = $state<EditAlbumModal>();
	let backHref = $derived(getReturnHref(page.url, '/albums'));
	let backLabel = $derived.by(() => {
		const path = new URL(backHref, page.url.origin).pathname;
		return path === '/artist' ? 'Artist' : (destinations.find(({ href }) => href === path)?.label ?? 'Back');
	});

	let id = $derived(parseEntityId(page.url.searchParams.get('id')));
	let artistId = $derived(parseEntityId(page.url.searchParams.get('artist_id')));
	let validId = $derived(id !== null && artistId !== null);
	let album = $derived(
		validId ? $database?.albums.find((item) => item.id === id && item.artist_id === artistId) : undefined,
	);
	let artist = $derived(validId ? $database?.artists.find((item) => item.id === artistId) : undefined);
	let status = $derived(
		!validId || ($database && (!album || !artist)) ? 'Album not found.'
		: album && artist ? ''
		: 'Loading album...',
	);

	async function deleteAlbum() {
		if (!album) return;

		await albumsLibrary.delete(album.id);
		await goto(backHref, { replaceState: true });
	}
</script>

<svelte:head>
	<title>
		{album && artist ? `${album.title} by ${artist.name} · Better Music` : 'Album · Better Music'}
	</title>
</svelte:head>

{#if status}
	<div class="flex min-h-72 items-center justify-center">
		{#if status === 'Loading album...'}
			<span class="loading loading-lg text-base-content" aria-label={status}> </span>
		{:else}
			<div class="text-center">
				<div class="bg-base-200 mx-auto mb-4 flex size-14 items-center justify-center rounded-full">
					<SadFaceIcon class="text-base-content/50 size-6" />
				</div>

				<p class="text-base-content/60">
					{status}
				</p>

				<div class="mt-3"><LibraryBackLink href="/albums" label="Back to albums" /></div>
			</div>
		{/if}
	</div>
{:else if album && artist}
	<article class="relative mx-auto max-w-7xl">
		{#key album.id}
			<DetailHeader
				entity="album"
				{backHref}
				{backLabel}
				onedit={() => editModal?.open()}
				ondelete={() => deleteDialog?.showModal()}
			/>
		{/key}

		<div class="grid items-start lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-8 xl:gap-10">
			<div
				class={[
					'relative overflow-hidden max-lg:-mt-[calc(0.5rem+var(--library-safe-top))] max-lg:-mr-[max(1rem,env(safe-area-inset-right))] max-lg:-ml-[max(1rem,env(safe-area-inset-left))] max-lg:max-h-128 lg:rounded-xl max-lg:[&>*:first-child]:absolute max-lg:[&>*:first-child]:inset-0 max-lg:[&>*:first-child]:h-full max-lg:[&>*:first-child>*]:rounded-none',
					album.listened ? 'max-lg:aspect-[6/7]' : 'max-lg:aspect-[5/4]',
				]}
			>
				<MediaThumbnail
					variant="album-preview"
					imageUrl={album.cover_url ?? undefined}
					alt={`${album.title} album cover`}
					label={album.title}
				/>
				<div
					class="from-base-300 via-base-300/85 pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-linear-to-t via-30% to-transparent lg:hidden [html[data-theme=bettermusic]_&]:from-(--bm-canvas) [html[data-theme=bettermusic]_&]:via-(--bm-canvas)/85"
				></div>
			</div>

			<div class="relative -mt-12 min-w-0 pb-4 lg:mt-0 lg:pt-2">
				<h1
					class="text-3xl leading-[1.1] font-extrabold tracking-tight wrap-break-word sm:text-5xl xl:text-6xl"
				>
					{album.title}
					<RecordSyncBadge entity="album" id={album.id} />
				</h1>
				<p class="mt-1 text-base font-semibold wrap-break-word sm:text-xl xl:text-2xl">
					<a
						class="text-(--bm-accent) hover:underline"
						href={withReturnTo(`/artist?id=${artist.id}`, page.url)}>{artist.name}</a
					>
					{#if album.year}
						<span class="text-(--bm-text-muted)">
							<span aria-hidden="true" class="mr-1">·</span>{album.year}
						</span>
					{/if}
				</p>

				<AlbumDetailActions {album} onmarklistened={() => editModal?.markListened()} />
				<AlbumDetailDates {album} />
				<AlbumNotes comment={album.comment} />
			</div>
		</div>
	</article>

	<EditAlbumModal
		bind:this={editModal}
		{album}
		{artist}
		onsave={(payload) => albumsLibrary.update(album.id, payload)}
	/>

	<DeleteConfirmationDialog
		bind:dialog={deleteDialog}
		title="Delete album?"
		description={`“${album.title}” will be permanently removed from your library.`}
		confirmLabel="Delete album"
		onconfirm={deleteAlbum}
	/>
{/if}
