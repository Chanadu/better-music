<script lang="ts">
	import { createDraggable } from '@dnd-kit/svelte';
	import { untrack, type Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { useReturnUrl, withReturnTo } from '$lib/scripts/navigation';
	import type { PodiumChange } from '$lib/scripts/album-podium.svelte';
	import type { Album } from '$lib/scripts/types';

	let {
		album,
		artist,
		featured = false,
		disabled,
		change,
		class: className,
		children,
	}: {
		album: Album;
		artist?: string;
		featured?: boolean;
		disabled: boolean;
		change: (intent: PodiumChange) => void;
		class: ClassValue;
		children: Snippet;
	} = $props();

	const instructionsId = $props.id();
	const returnUrl = useReturnUrl();
	const type = untrack(() => (featured ? 'featured' : 'album'));
	const drag = createDraggable({
		type,
		get id() {
			return `${type}-${album.id}`;
		},
		get disabled() {
			return disabled;
		},
		get data() {
			return { albumId: album.id, coverUrl: album.cover_url, artist };
		},
	});
	function handleKey(event: KeyboardEvent) {
		if (disabled || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

		const rank = featured && event.key === 'Delete' ? null : Number(event.key);
		if (rank !== null && ![1, 2, 3].includes(rank)) return;

		event.preventDefault();
		change({ albumId: album.id, rank });
	}
</script>

<a
	href={withReturnTo(`/album?id=${album.id}&artist_id=${album.artist_id}`, returnUrl())}
	draggable={false}
	onkeydown={handleKey}
	oncontextmenu={(event) => {
		if (!disabled && ((event instanceof PointerEvent && event.pointerType === 'touch') || drag.isDragging))
			event.preventDefault();
	}}
	aria-keyshortcuts={disabled ? undefined
	: featured ? '1 2 3 Delete'
	: '1 2 3'}
	aria-describedby={disabled ? undefined : instructionsId}
	data-album-draggable={disabled ? undefined : ''}
	class={[
		className,
		!disabled && 'select-none [-webkit-touch-callout:none] active:cursor-grabbing [&_img]:pointer-events-none',
		!disabled && !featured && 'active:ring-2 active:ring-(--bm-accent) active:ring-inset',
		featured && 'transition-opacity duration-150 ease-out motion-reduce:transition-none',
		drag.isDragging && 'opacity-50',
	]}
	{@attach drag.attach}
>
	{@render children()}
</a>

{#if !disabled}
	<span id={instructionsId} hidden>
		{featured ?
			'Press 1, 2, or 3 to move this album on the podium, or Delete to remove it from the podium.'
		:	'Press 1, 2, or 3 to place this album on the podium.'}
	</span>
{/if}
