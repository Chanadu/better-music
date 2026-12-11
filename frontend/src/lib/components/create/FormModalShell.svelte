<script lang="ts">
	import { Check, ChevronLeft, X } from '@lucide/svelte';
	import ModalShell from '$lib/components/common/ModalShell.svelte';
	import { tick, type Snippet } from 'svelte';

	let {
		dialog = $bindable(),
		title,
		saveLabel,
		error = '',
		saving = false,
		busy = false,
		canSave,
		layout = 'sheet',
		warm = false,
		dirty = false,
		onback,
		onsave,
		onclose,
		children,
	}: {
		dialog?: HTMLDialogElement;
		title: string;
		saveLabel: string;
		error?: string;
		saving?: boolean;
		busy?: boolean;
		canSave: boolean;
		layout?: 'sheet' | 'workflow';
		warm?: boolean;
		dirty?: boolean;
		onback?: () => void;
		onsave: () => void;
		onclose?: () => void;
		children: Snippet;
	} = $props();
	const titleId = $props.id();
	const discardTitleId = `${titleId}-discard`;
	const discardDescriptionId = `${titleId}-discard-description`;
	let discardDialog = $state<HTMLDialogElement>();
	const splitMobileWorkflow = $derived(layout === 'workflow' && Boolean(onback));
	let formContent: HTMLDivElement;
	let heading: HTMLHeadingElement;

	function requestClose() {
		if (saving || busy) return;
		if (dirty) discardDialog?.showModal();
		else dialog?.close();
	}

	let previousTitle = '';
	$effect(() => {
		const nextTitle = title;
		if (previousTitle && previousTitle !== nextTitle && dialog?.open) {
			void tick().then(() => {
				if (formContent) formContent.scrollTop = 0;
				heading?.scrollIntoView({ block: 'start' });
				heading?.focus({ preventScroll: true });
			});
		}
		previousTitle = nextTitle;
	});
</script>

<ModalShell
	bind:dialog
	labelledBy={titleId}
	{layout}
	class={splitMobileWorkflow ? 'max-sm:flex max-sm:flex-col max-sm:overflow-hidden!' : undefined}
	backdropDisabled={saving || busy}
	onbackdrop={requestClose}
	{onclose}
	oncancel={(event) => {
		event.preventDefault();
		if (saving || busy) return;
		if (onback) onback();
		else requestClose();
	}}
>
	{#if layout === 'sheet'}
		<div aria-hidden="true" class="mx-auto -mt-2 mb-3 h-1 w-9 rounded-full bg-(--bm-accent) sm:hidden"></div>
	{/if}

	<div class="mb-4 flex shrink-0 items-center gap-2">
		{#if onback}
			<button
				type="button"
				class="library-menu-trigger -ms-2 shrink-0"
				aria-label="Back"
				disabled={saving || busy}
				onclick={onback}
			>
				<ChevronLeft size={21} aria-hidden="true" />
			</button>
		{/if}
		<h2
			id={titleId}
			bind:this={heading}
			tabindex="-1"
			class="min-w-0 flex-1 text-xl font-semibold tracking-tight focus:outline-none sm:text-2xl"
		>
			{title}
		</h2>
		<button
			type="button"
			class="library-menu-trigger -me-2 shrink-0"
			aria-label="Close"
			disabled={saving || busy}
			onclick={requestClose}
		>
			<X size={20} aria-hidden="true" />
		</button>
	</div>

	<form
		aria-busy={saving}
		class={[
			'flex flex-col',
			splitMobileWorkflow ? 'max-sm:min-h-0 max-sm:flex-1' : (
				layout === 'workflow' && 'max-sm:min-h-[calc(100%-3.75rem)]'
			),
		]}
		onsubmit={(event) => {
			event.preventDefault();
			if (canSave && !saving && !busy) onsave();
		}}
	>
		<div
			bind:this={formContent}
			class={['grow', splitMobileWorkflow && 'max-sm:min-h-0 max-sm:overflow-y-auto max-sm:overscroll-contain']}
		>
			{@render children()}
			{#if error}
				<p
					class="mt-4 rounded-lg bg-(--bm-danger)/10 p-3 text-sm wrap-anywhere text-(--bm-danger)"
					role="alert"
				>
					{error}
				</p>
			{/if}
		</div>

		<div
			class={[
				'mt-5 flex shrink-0 flex-wrap gap-2.5 border-t border-(--bm-border) pt-4 sm:justify-end',
				splitMobileWorkflow && 'max-sm:mt-0',
			]}
		>
			{#if !onback && layout === 'workflow'}
				<button
					type="button"
					class="library-dialog-button hidden bg-(--bm-secondary) hover:brightness-110 sm:inline-flex"
					disabled={saving || busy}
					onclick={requestClose}>Cancel</button
				>
			{/if}
			<button
				type="submit"
				class={[
					'library-dialog-button grow text-(--bm-primary-text) hover:brightness-95 sm:min-w-36 sm:grow-0',
					warm ? 'bg-(--bm-warm-accent)' : 'bg-(--bm-primary)',
				]}
				disabled={!canSave || saving || busy}
			>
				{#if warm && !saving}<Check size={17} aria-hidden="true" />{/if}
				{saving ? 'Saving…' : saveLabel}
			</button>
		</div>
	</form>
</ModalShell>

<ModalShell bind:dialog={discardDialog} labelledBy={discardTitleId} describedBy={discardDescriptionId} class="max-w-sm">
	<h2 id={discardTitleId} class="text-xl font-semibold">Discard changes?</h2>
	<p id={discardDescriptionId} class="mt-2 text-sm text-(--bm-text-muted)">Your unsaved changes will be lost.</p>
	<div class="mt-5 flex flex-wrap justify-end gap-2.5">
		<form method="dialog">
			<!-- svelte-ignore a11y_autofocus -->
			<button class="library-dialog-button bg-(--bm-secondary) hover:brightness-110" autofocus
				>Keep editing</button
			>
		</form>
		<button
			type="button"
			class="library-dialog-button bg-(--bm-danger) text-(--bm-danger-text) hover:brightness-95"
			onclick={() => {
				discardDialog?.close();
				dialog?.close();
			}}>Discard changes</button
		>
	</div>
</ModalShell>
