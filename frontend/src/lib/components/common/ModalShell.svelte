<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		dialog = $bindable(),
		class: className = '',
		labelledBy,
		describedBy,
		layout = 'center',
		backdropDisabled = false,
		onclose,
		oncancel,
		onbackdrop,
		children,
	}: {
		dialog?: HTMLDialogElement;
		class?: string;
		labelledBy: string;
		describedBy?: string;
		layout?: 'center' | 'sheet' | 'workflow';
		backdropDisabled?: boolean;
		onclose?: (event: Event) => void;
		oncancel?: (event: Event) => void;
		onbackdrop?: () => void;
		children: Snippet;
	} = $props();
</script>

<dialog
	bind:this={dialog}
	aria-labelledby={labelledBy}
	aria-describedby={describedBy}
	class={[
		'fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent text-(--bm-text) backdrop:bg-black/65 open:grid open:justify-items-center',
		layout === 'sheet' ? 'items-end sm:items-center' : 'items-center',
	]}
	{onclose}
	oncancel={(event) => {
		if (backdropDisabled) event.preventDefault();
		oncancel?.(event);
	}}
>
	{#if !backdropDisabled}
		<form
			method="dialog"
			class="absolute inset-0"
			onsubmit={(event) => {
				if (!onbackdrop) return;
				event.preventDefault();
				onbackdrop();
			}}
		>
			<button class="size-full" tabindex="-1" aria-hidden="true"></button>
		</form>
	{/if}
	<div
		class={[
			'relative z-10 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-(--bm-border) bg-(--bm-surface) p-5 shadow-xl sm:p-6',
			layout !== 'workflow' && 'max-w-lg',
			layout === 'sheet' &&
				'max-sm:max-h-[calc(100dvh-env(safe-area-inset-top)-1rem)] max-sm:w-full max-sm:rounded-t-2xl max-sm:rounded-b-none max-sm:border-b-0 max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))]',
			layout === 'workflow' &&
				'max-w-2xl max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:rounded-none max-sm:border-0 max-sm:bg-(--bm-canvas) max-sm:pt-[max(1.25rem,env(safe-area-inset-top))] max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))]',
			className,
		]}
	>
		{@render children()}
	</div>
</dialog>
