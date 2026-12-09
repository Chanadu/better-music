<script lang="ts">
	import { Ellipsis, Pencil, Trash2 } from '@lucide/svelte';
	import { Button } from 'flowbite-svelte';
	import LibraryBackLink from './LibraryBackLink.svelte';
	import LibraryControlTray from './LibraryControlTray.svelte';

	let {
		backHref,
		backLabel,
		entity,
		onedit,
		ondelete,
	}: {
		backHref: string;
		backLabel: string;
		entity: 'album' | 'artist';
		onedit: () => void;
		ondelete: () => void;
	} = $props();

	let open = $state(false);
	const actionClass = 'library-action-hover h-11 w-11 shrink-0 border-0 bg-transparent! p-0! text-(--bm-primary)!';
</script>

<header class="absolute inset-x-0 top-0 z-10 flex h-11 items-center justify-between lg:relative lg:mb-6">
	<LibraryBackLink href={backHref} label={backLabel} ariaLabel={`Go back · ${backLabel}`} />

	<LibraryControlTray
		bind:open
		openLabel={`${entity === 'album' ? 'Album' : 'Artist'} actions`}
		closeLabel={`Close ${entity} actions`}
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
		class={actionClass}
		aria-label={`Edit ${entity}`}
		{onkeydown}
		onclick={(event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
			event.currentTarget.focus({ preventScroll: true });
			onedit();
		}}
	>
		<Pencil size={18} aria-hidden="true" />
	</Button>
	<Button
		type="button"
		color="alternative"
		class={actionClass}
		aria-label={`Delete ${entity}`}
		{onkeydown}
		onclick={(event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
			event.currentTarget.focus({ preventScroll: true });
			ondelete();
		}}
	>
		<Trash2 size={18} aria-hidden="true" />
	</Button>
{/snippet}
