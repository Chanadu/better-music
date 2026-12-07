<script lang="ts">
	import { pointerIntersection } from '@dnd-kit/collision';
	import { createDroppable } from '@dnd-kit/svelte';
	import type { Snippet } from 'svelte';

	let { active, separated, children }: { active: boolean; separated: boolean; children: Snippet } = $props();

	const remove = createDroppable({
		id: 'remove',
		collisionDetector: pointerIntersection,
		accept: 'featured',
		get disabled() {
			return !active;
		},
	});

	const targeted = $derived(active && remove.isDropTarget);
</script>

<section
	aria-label="Listening history"
	{@attach remove.attach}
	class={[
		'@container relative isolate border-t border-(--bm-text)/25 sm:pt-1 @min-[44rem]:border-t-0 @min-[44rem]:pt-2',
		separated && 'mt-3 sm:mt-4',
	]}
	data-podium-removal={targeted ? 'targeted' : undefined}
>
	{@render children()}
	<div
		aria-hidden="true"
		data-podium-removal-surface
		class={[
			'absolute inset-0 z-10 transition-opacity duration-150 ease-out motion-reduce:transition-none',
			active ? 'opacity-100' : 'pointer-events-none opacity-0',
		]}
	>
		<div
			data-podium-removal-highlight
			class={[
				'pointer-events-none sticky top-0 h-[min(100%,100dvh)] rounded-xl',
				targeted ? 'bm-drop-targeted bg-(--bm-accent)/22' : 'bm-drop-available bg-(--bm-accent)/12',
			]}
		></div>
	</div>
</section>
