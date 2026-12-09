<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import { Button } from 'flowbite-svelte';

	let { label, pendingLabel, busy }: { label: string; pendingLabel: string; busy: boolean } = $props();
</script>

<Button
	type="submit"
	color="alternative"
	loading={busy}
	class="library-nav-focus min-h-12 w-full gap-2 rounded-xl! bg-(--bm-primary)! text-base! font-semibold! text-(--bm-primary-text)! enabled:hover:brightness-95 enabled:active:brightness-90 disabled:opacity-65"
>
	{#if busy}
		{pendingLabel}
	{:else}
		{label}
		<ArrowRight size={18} aria-hidden="true" />
	{/if}
</Button>
