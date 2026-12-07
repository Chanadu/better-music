<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		title,
		icon: Icon,
		tone = 'primary',
		value,
		description,
		secondary,
		onclick,
		disabled,
		children,
	}: {
		title: string;
		icon: typeof ChevronRight;
		tone?: 'primary' | 'accent' | 'error';
		value?: string;
		description?: string;
		secondary?: Snippet;
		onclick?: () => void;
		disabled?: boolean;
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
		{#if secondary}
			<span class="block text-xs leading-snug text-(--more-muted)">{@render secondary()}</span>
		{:else if description}
			<span class="block text-xs leading-snug text-(--more-muted)">{description}</span>
		{/if}
	</span>
	{#if value}
		<span class="text-right text-xs text-(--more-muted) sm:text-sm">{value}</span>
	{/if}
{/snippet}

{#if onclick}
	<button
		type="button"
		class="more-setting-row library-nav-focus rounded-lg px-1 transition-colors enabled:hover:bg-(--more-button-bg) disabled:opacity-60"
		{onclick}
		{disabled}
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
