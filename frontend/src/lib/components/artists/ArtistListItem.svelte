<script lang="ts">
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import { ratingColor } from '$lib/scripts/rating-colors';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import { useReturnUrl, withReturnTo } from '$lib/scripts/navigation';
	import { newlyAdded } from '$lib/scripts/newly-added';
	import type { Artist } from '$lib/scripts/types';

	interface Props {
		artist: Artist;
		albumCount: number;
		averageRating: number | null;
	}

	let { artist, albumCount, averageRating }: Props = $props();
	const returnUrl = useReturnUrl();

	const dateFormatter = new Intl.DateTimeFormat(undefined, {
		month: '2-digit',
		day: '2-digit',
		year: '2-digit',
	});
</script>

<li class="group/artist-list-item indicator rounded-box hover-lift block w-full">
	{#if $newlyAdded.artistIds.has(artist.id)}
		<span
			class="status status-success indicator-item indicator-start indicator-top top-1"
			aria-label="Newly added"
			title="Newly added"
		>
		</span>
	{/if}

	<a
		href={withReturnTo(`/artist?id=${artist.id}`, returnUrl())}
		class="list-row group-hover/artist-list-item:bg-base-300"
		aria-label={`Open ${artist.name}`}
	>
		<MediaThumbnail
			variant="list"
			imageUrl={artist.cover_url ?? ''}
			label={artist.name}
			alt={`${artist.name} artist image`}
		/>

		<div class="self-center">
			<div class="flex items-center gap-2">
				{artist.name}
				<RecordSyncBadge entity="artist" id={artist.id} />
			</div>

			<div class="text-base-content/60 text-xs font-semibold uppercase">
				{albumCount}

				{albumCount === 1 ? 'Album' : 'Albums'}
				{#if averageRating !== null}
					•
					<span style:color={ratingColor(averageRating)}>
						Avg {averageRating.toFixed(1)}
					</span>
				{/if}

				• Added {dateFormatter.format(new Date(artist.created_at))}
			</div>
		</div>
	</a>
</li>
