<script lang="ts">
	import YearField from '../common/YearField.svelte';
	import FloatingField from '../common/FloatingField.svelte';
	import type { Artist } from '$lib/scripts/types';

	let {
		artists,
		artistId = $bindable(''),
		name = $bindable(''),
		year = $bindable(''),
		yearValid = $bindable(true),
		lockedArtist,
	}: {
		artists: Artist[];
		artistId?: string;
		name?: string;
		year?: string;
		yearValid?: boolean;
		lockedArtist?: string;
	} = $props();
</script>

<div class="grid gap-3.5">
	{#if lockedArtist !== undefined}
		<dl class="grid gap-1.5">
			<dt class="text-sm font-medium text-(--bm-text-muted)">Artist</dt>
			<dd class="text-base font-semibold wrap-anywhere sm:text-sm">{lockedArtist}</dd>
		</dl>
	{:else}
		<FloatingField label="Artist">
			<select name="artistId" class="library-field" bind:value={artistId}>
				<option value="">Select artist</option>
				{#each artists as artist (artist.id)}
					<option value={artist.id.toString()}>{artist.name}</option>
				{/each}
			</select>
		</FloatingField>
	{/if}

	<div class="grid items-start gap-3.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
		<FloatingField label="Album title">
			<input name="album-title" type="text" class="library-field" placeholder="Album title" bind:value={name} />
		</FloatingField>
		<YearField bind:value={year} bind:valid={yearValid} />
	</div>
</div>
