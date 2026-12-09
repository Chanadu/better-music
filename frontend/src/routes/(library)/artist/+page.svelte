<script lang="ts">
	import { LoaderCircle, UserRound } from '@lucide/svelte';
	import ArtistOverview from '$lib/components/artists/ArtistOverview.svelte';
	import DetailHeader from '$lib/components/common/DetailHeader.svelte';
	import LibraryBackLink from '$lib/components/common/LibraryBackLink.svelte';
	import { destinations } from '$lib/scripts/library-navigation';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import DiscographySection from '$lib/components/artists/DiscographySection.svelte';
	import EditArtistModal from '$lib/components/artists/EditArtistModal.svelte';
	import DeleteConfirmationDialog from '$lib/components/common/DeleteConfirmationDialog.svelte';
	import CreateAlbumModal from '$lib/components/create/CreateAlbumModal.svelte';
	import { database, artistsLibrary, parseEntityId } from '$lib/scripts/database';
	import { getReturnHref } from '$lib/scripts/navigation';

	let albumDialog = $state<HTMLDialogElement>();
	let deleteDialog = $state<HTMLDialogElement>();
	let editModal = $state<EditArtistModal>();
	let backHref = $derived(getReturnHref(page.url, '/artists'));
	let backLabel = $derived.by(() => {
		const path = new URL(backHref, page.url.origin).pathname;
		return path === '/album' ? 'Album' : (destinations.find(({ href }) => href === path)?.label ?? 'Back');
	});

	let id = $derived(parseEntityId(page.url.searchParams.get('id')));
	let validId = $derived(id !== null);
	let artist = $derived(validId ? $database?.artists.find((item) => item.id === id) : undefined);
	let status = $derived(
		!validId || ($database && !artist) ? 'Artist not found.'
		: artist ? ''
		: 'Loading artist...',
	);

	let albums = $derived($database?.albums.filter((album) => album.artist_id === artist?.id) ?? []);
	let listenedCount = $derived(albums.filter((album) => album.listened).length);
	let ratedAlbums = $derived(albums.filter((album) => typeof album.rating === 'number'));
	let averageRating = $derived(
		ratedAlbums.length ? ratedAlbums.reduce((total, album) => total + album.rating!, 0) / ratedAlbums.length : null,
	);
	let deleteBlockedReason = $derived(
		albums.length > 0 ?
			`Remove ${albums.length === 1 ? 'the album' : `all ${albums.length} albums`} from this artist first.`
		:	undefined,
	);

	async function deleteArtist() {
		if (!artist) return;

		await artistsLibrary.delete(artist.id);
		await goto(backHref, { replaceState: true });
	}
</script>

<svelte:head>
	<title>
		{artist ? `${artist.name} · Better Music` : 'Artist · Better Music'}
	</title>
</svelte:head>

{#if status}
	<div class="flex min-h-72 items-center justify-center text-center text-(--bm-text-muted)">
		{#if status === 'Loading artist...'}
			<p role="status" class="flex items-center gap-2">
				<LoaderCircle size={20} class="motion-safe:animate-spin" aria-hidden="true" />
				{status}
			</p>
		{:else}
			<div class="grid justify-items-center gap-3">
				<UserRound size={32} class="text-(--bm-accent)" aria-hidden="true" />
				<p>{status}</p>
				<LibraryBackLink href="/artists" label="Back to artists" />
			</div>
		{/if}
	</div>
{:else if artist}
	<article class="relative mx-auto max-w-7xl text-(--bm-text)">
		{#key artist.id}
			<DetailHeader
				entity="artist"
				{backHref}
				{backLabel}
				onedit={() => editModal?.open()}
				ondelete={() => deleteDialog?.showModal()}
			/>
		{/key}

		<ArtistOverview {artist} albumCount={albums.length} {listenedCount} {averageRating} />
		<DiscographySection {albums} onadd={() => albumDialog?.showModal()} />
	</article>

	<EditArtistModal bind:this={editModal} {artist} onsave={(payload) => artistsLibrary.update(artist.id, payload)} />

	<DeleteConfirmationDialog
		bind:dialog={deleteDialog}
		title="Delete artist?"
		description={`${artist.name} will be permanently removed from your library.`}
		confirmLabel="Delete artist"
		disabledReason={deleteBlockedReason}
		onconfirm={deleteArtist}
	/>

	<CreateAlbumModal bind:dialog={albumDialog} initialArtistId={artist.id} />
{/if}
