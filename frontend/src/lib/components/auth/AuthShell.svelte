<script lang="ts">
	import { Play } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let { title, children, footer }: { title: string; children: Snippet; footer?: Snippet } = $props();
	const titleId = $props.id();
</script>

<svelte:head>
	<title>{title} · Better Music</title>
</svelte:head>

<main
	aria-labelledby={titleId}
	data-ui-theme="slate-glacier"
	class="grid min-h-dvh bg-(--bm-canvas) font-normal text-(--bm-text) selection:bg-(--bm-primary) selection:text-(--bm-primary-text) sm:place-items-center sm:px-8 sm:py-12"
>
	<div
		class="relative isolate flex w-full flex-col overflow-hidden px-[max(1.5rem,env(safe-area-inset-left))] pt-[max(2.5rem,env(safe-area-inset-top))] pr-[max(1.5rem,env(safe-area-inset-right))] pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:max-w-lg sm:rounded-2xl sm:border sm:border-(--bm-border) sm:bg-(--bm-surface) sm:p-10"
	>
		<div aria-hidden="true" class="pointer-events-none absolute -end-3 -top-3 -z-10">
			{#each [56, 86, 116, 146, 176] as radius (radius)}
				<span
					class="absolute end-0 top-0 translate-x-1/2 -translate-y-1/2 rounded-full border border-(--bm-accent)"
					style:width="{radius * 2}px"
					style:height="{radius * 2}px"
					style:opacity={0.52 - (radius - 56) / 300}
				></span>
			{/each}
		</div>

		<header class="mb-7 sm:mb-8">
			<div class="mb-7 flex items-center gap-2.5 font-semibold text-(--bm-primary) sm:mb-8">
				<span class="grid size-7 place-items-center rounded-full bg-(--bm-primary) text-(--bm-primary-text)">
					<Play size={13} class="ms-0.5 fill-current" aria-hidden="true" />
				</span>
				Better Music
			</div>
			<h1 id={titleId} class="text-[2rem]/tight font-bold tracking-[-0.03em] text-balance sm:text-4xl">
				{title}
			</h1>
		</header>

		{@render children()}

		{#if footer}
			<footer class="mt-5 flex flex-col gap-2 text-center text-sm/relaxed text-(--bm-text-muted)">
				{@render footer()}
			</footer>
		{/if}
	</div>
</main>
