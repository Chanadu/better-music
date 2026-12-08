<script lang="ts">
	import { Check, CircleAlert, Info, X } from '@lucide/svelte';
	import { Toast } from 'flowbite-svelte';
	import type { LibraryNotice } from '$lib/scripts/library-notice';
	import MediaThumbnail from './MediaThumbnail.svelte';

	let { notice, ondismiss }: { notice: LibraryNotice; ondismiss: () => void } = $props();

	const variants = {
		success: { accent: 'var(--color-success)', icon: Check, duration: 4500 },
		info: { accent: 'var(--color-info)', icon: Info, duration: 6000 },
		error: { accent: 'var(--color-error)', icon: CircleAlert, duration: 8000 },
	};
	const variant = $derived(variants[notice.kind]);
	const Icon = $derived(variant.icon);
</script>

<div
	popover="manual"
	{@attach (node) => node.showPopover?.()}
	style:--toast-accent={variant.accent}
	style:--toast-duration={`${variant.duration}ms`}
	class="pointer-events-none fixed inset-auto inset-x-4 bottom-[calc(var(--library-bottom-spacing)+0.75rem)] z-50 mx-auto w-auto max-w-sm overflow-visible bg-transparent lg:right-[max(1.5rem,env(safe-area-inset-right))] lg:bottom-[max(1.5rem,env(safe-area-inset-bottom))] lg:left-auto lg:w-96"
>
	<Toast
		dismissable={false}
		role={notice.kind === 'error' ? 'alert' : 'status'}
		params={{ duration: 0 }}
		class="group/toast border-base-content/25 bg-base-100 text-base-content pointer-events-auto relative block max-w-none overflow-hidden rounded-xl border border-b-0 border-l-3 border-l-(--toast-accent) p-0 shadow-lg shadow-black/25"
	>
		<div class="flex min-h-16 items-center gap-3 py-2.5 pr-2 pl-3">
			<div class="size-9 shrink-0 overflow-hidden rounded-md" aria-hidden="true">
				{#if notice.album}
					<MediaThumbnail variant="card" imageUrl={notice.album.coverUrl} label={notice.album.title} />
				{:else}
					<div class="grid size-full place-items-center bg-(--toast-accent)/15 text-(--toast-accent)">
						<Icon size={18} />
					</div>
				{/if}
			</div>
			<div class="min-w-0 flex-1 wrap-anywhere">
				<p class="leading-snug font-semibold">{notice.title}</p>
				{#if notice.detail}
					<p class="text-base-content/80 mt-0.5 text-xs leading-snug">{notice.detail}</p>
				{/if}
			</div>
			{#if notice.album && notice.kind === 'success'}
				<Check size={18} class="mx-2 shrink-0 text-(--toast-accent)" aria-hidden="true" />
			{:else}
				<button
					type="button"
					class="library-nav-focus text-base-content/75 hover:bg-base-content/10 hover:text-base-content grid size-11 shrink-0 place-items-center rounded-md lg:size-9"
					aria-label="Dismiss notification"
					onclick={ondismiss}
				>
					<X size={16} aria-hidden="true" />
				</button>
			{/if}
		</div>
		<div aria-hidden="true" class="bg-base-content/25 absolute inset-x-0 bottom-0 h-0.5">
			<div
				data-toast-countdown
				class="h-full origin-left animate-[library-toast-countdown_var(--toast-duration)_linear_forwards] bg-(--toast-accent) group-focus-within/toast:[animation-play-state:paused] group-hover/toast:[animation-play-state:paused] motion-reduce:[animation-timing-function:step-end]"
				onanimationend={ondismiss}
			></div>
		</div>
	</Toast>
</div>
