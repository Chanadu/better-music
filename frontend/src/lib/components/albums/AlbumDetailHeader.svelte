<script lang="ts">
	import { ChevronLeft, Ellipsis, Pencil, Trash2 } from '@lucide/svelte';
	import { Button } from 'flowbite-svelte';
	import LibraryControlTray from '$lib/components/common/LibraryControlTray.svelte';

	let {
		backHref,
		backLabel,
		onedit,
		ondelete,
	}: {
		backHref: string;
		backLabel: string;
		onedit: () => void;
		ondelete: () => void;
	} = $props();

	let open = $state(false);
</script>

<header class="absolute inset-x-0 top-0 z-10 flex h-11 items-center justify-between lg:relative lg:mb-6">
	<a
		href={backHref}
		class="inline-flex h-11 items-center gap-1 rounded-lg bg-(--bm-canvas)/80 px-2.5 font-semibold text-(--bm-primary) hover:text-(--bm-text) lg:bg-transparent lg:pl-0"
		aria-label={`Go back · ${backLabel}`}
	>
		<ChevronLeft size={20} aria-hidden="true" />
		{backLabel}
	</a>

	<LibraryControlTray
		bind:open
		openLabel="Album actions"
		closeLabel="Close album actions"
		triggerSide="end"
		class={`rounded-lg bg-(--bm-canvas)/80 lg:hidden ${open ? 'w-33' : 'w-11'}`}
	>
		{#snippet trigger()}
			<Ellipsis size={24} />
		{/snippet}
		{#snippet children(onEscape)}
			<div class="flex h-full w-22">
				{@render actions(onEscape)}
			</div>
		{/snippet}
	</LibraryControlTray>

	<div class="hidden gap-2 lg:flex">
		{@render actions()}
	</div>
</header>

{#snippet actions(onkeydown?: (event: KeyboardEvent) => void)}
	<Button
		type="button"
		color="alternative"
		class="h-11 w-11 border-0 bg-transparent! p-0! text-(--bm-primary)! hover:bg-(--bm-primary)/10!"
		aria-label="Edit album"
		onclick={onedit}
		{onkeydown}
	>
		<Pencil size={18} aria-hidden="true" />
	</Button>
	<Button
		type="button"
		color="alternative"
		class="h-11 w-11 border-0 bg-transparent! p-0! text-(--bm-primary)! hover:bg-(--bm-primary)/10!"
		aria-label="Delete album"
		onclick={ondelete}
		{onkeydown}
	>
		<Trash2 size={18} aria-hidden="true" />
	</Button>
{/snippet}
