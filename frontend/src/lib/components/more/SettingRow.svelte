<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		title,
		icon: Icon,
		tone = 'primary',
		description,
		onclick,
		children,
	}: {
		title: string;
		icon: typeof ChevronRight;
		tone?: 'primary' | 'accent' | 'error';
		description?: string;
		onclick?: () => void;
		children?: Snippet;
	} = $props();

	const tones = {
		primary: 'text-(--more-primary)',
		accent: 'text-(--more-accent)',
		error: 'text-error',
	};
</script>

{#snippet rowContent()}
	<span class={['grid size-7 place-items-center', tones[tone]]}>
		<Icon size={17} aria-hidden="true" />
	</span>
	<span class="min-w-0 flex-1 wrap-anywhere">
		<span class="block font-medium">{title}</span>
		{#if description}
			<span class="block text-xs leading-snug text-(--more-muted)">{description}</span>
		{/if}
	</span>
{/snippet}

{#if onclick}
	<button
		type="button"
		class="more-setting-row library-nav-focus rounded-lg px-1 transition-colors hover:bg-(--more-button-bg)"
		{onclick}
	>
		{@render rowContent()}
		<ChevronRight size={16} class="shrink-0 text-(--more-muted)" aria-hidden="true" />
	</button>
{:else}
	<div class="more-setting-row">
		{@render rowContent()}
		{@render children?.()}
	</div>
{/if}
