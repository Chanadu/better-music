<script lang="ts">
	import { ChevronRight, Star } from '@lucide/svelte';
	import MediaThumbnail from '$lib/components/common/MediaThumbnail.svelte';
	import RecordSyncBadge from '$lib/components/common/RecordSyncBadge.svelte';
	import { database } from '$lib/scripts/database';
	import { useReturnUrl, withReturnTo } from '$lib/scripts/navigation';

	let { mode }: { mode: 'listened' | 'added' } = $props();
	const returnUrl = useReturnUrl();
	let listened = $derived(mode === 'listened');
	let title = $derived(listened ? 'Recently listened' : 'Recently added');
	let headingId = $derived(`recently-${mode}-heading`);
	let dateField: 'listened_at' | 'created_at' = $derived(listened ? 'listened_at' : 'created_at');
	const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

	function timestamp(value?: string | null) {
		return Date.parse(value ?? '') || 0;
	}

	function displayDate(value: string) {
		const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
		return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
	}

	let recentAlbums = $derived(
		($database?.albums ?? [])
			.filter((album) => album.listened === listened)
			.sort((a, b) => timestamp(b[dateField]) - timestamp(a[dateField]) || b.id.localeCompare(a.id))
			.slice(0, listened ? 4 : 5),
	);
	let fillHistory = $derived(listened && recentAlbums.length >= 3);
	let artistNames = $derived(new Map($database?.artists.map((artist) => [artist.id, artist.name])));
</script>

<section aria-labelledby={headingId} class={fillHistory ? 'lg:flex lg:flex-col' : undefined}>
	<h2 id={headingId} class={['mb-2 text-xl font-semibold', listened && 'lg:mb-1.5 lg:pt-1.5']}>
		{title}
	</h2>

	{#if !$database}
		<p class="text-sm text-(--bm-text-muted)">Loading albums…</p>
	{:else if !recentAlbums.length}
		<p class="text-sm text-(--bm-text-muted)">
			{listened ? 'Albums you mark as listened appear here.' : 'New albums in your queue appear here.'}
		</p>
	{:else}
		<ul
			class={[
				!listened && 'grid grid-cols-3 gap-4 sm:grid-cols-5',
				fillHistory && 'lg:flex lg:flex-1 lg:flex-col',
			]}
		>
			{#each recentAlbums as album, index (album.id)}
				<li
					class={[
						'min-w-0',
						listened &&
							index > 0 &&
							'relative before:pointer-events-none before:absolute before:inset-x-4 before:top-0 before:border-t before:border-(--bm-text)/15',
						fillHistory && 'lg:flex-1',
						listened && index >= 3 && 'hidden min-[1400px]:flex',
						fillHistory && index < 3 && 'lg:flex',
						!listened && index >= 3 && 'hidden sm:block',
					]}
				>
					<a
						href={withReturnTo(`/album?id=${album.id}&artist_id=${album.artist_id}`, returnUrl())}
						class={[
							'hover:text-(--bm-accent)',
							listened ? 'flex items-center gap-3 py-2' : 'block',
							fillHistory && 'lg:flex-1',
						]}
					>
						<MediaThumbnail
							variant={listened ? 'list' : 'card'}
							imageUrl={album.cover_url ?? ''}
							label={album.title}
						/>
						<div
							class={[
								'min-w-0',
								listened ? 'grid flex-1 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3' : 'mt-2',
							]}
						>
							<p class="line-clamp-2 text-sm font-semibold wrap-break-word">
								{album.title}
								<RecordSyncBadge entity="album" id={album.id} />
							</p>
							<p
								class="col-start-1 row-start-2 line-clamp-2 text-xs wrap-break-word text-(--bm-text-muted)"
							>
								{artistNames.get(album.artist_id) ?? 'Unknown artist'}
							</p>
							{#if listened && album.rating != null && album.rating >= 1 && album.rating <= 5}
								<div class="col-start-2 row-start-1 flex justify-end gap-0.5 self-center">
									<span class="sr-only">{album.rating} out of 5 stars</span>
									{#each [1, 2, 3, 4, 5] as star (star)}
										<Star
											aria-hidden="true"
											size={14}
											fill="currentColor"
											class={star <= album.rating ?
												'text-(--bm-rating-filled)'
											:	'text-(--bm-text-muted)/35'}
										/>
									{/each}
								</div>
							{/if}
							{#if listened && album.listened_at}
								<time
									datetime={album.listened_at}
									class="col-start-2 row-start-2 text-right text-xs text-(--bm-text-muted)"
								>
									{displayDate(album.listened_at)}
								</time>
							{/if}
						</div>
						{#if listened}
							<ChevronRight size={16} class="shrink-0 text-(--bm-text-muted)" aria-hidden="true" />
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>
