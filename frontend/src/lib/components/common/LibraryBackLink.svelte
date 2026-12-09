<script lang="ts">
	import { ArrowLeft, ChevronLeft } from '@lucide/svelte';

	let { href, label, ariaLabel }: { href: string; label: string; ariaLabel?: string } = $props();
</script>

<a
	{href}
	aria-label={ariaLabel}
	class="library-nav-focus lg:library-action-hover inline-flex h-11 items-center rounded-lg font-semibold text-(--bm-primary) transition-colors motion-reduce:transition-none max-lg:gap-2 max-lg:border max-lg:border-(--bm-accent)/30 max-lg:bg-(--bm-canvas) max-lg:px-3 max-lg:text-sm max-lg:hover:border-(--bm-accent)/60 max-lg:hover:bg-(--bm-secondary) max-lg:active:bg-(--bm-secondary) lg:gap-1 lg:px-2.5"
>
	<ArrowLeft size={18} class="shrink-0 text-(--bm-accent) lg:hidden" aria-hidden="true" />
	<ChevronLeft size={20} class="hidden lg:block" aria-hidden="true" />
	{label}
</a>
