<script lang="ts">
	import ModalShell from './ModalShell.svelte';

	let {
		dialog = $bindable(),
		title,
		messages = [],
		confirmLabel,
		busyLabel,
		busy = false,
		error = '',
		disabled = false,
		disabledReason,
		onconfirm,
		onclose,
	}: {
		dialog?: HTMLDialogElement;
		title: string;
		messages?: string[];
		confirmLabel: string;
		busyLabel: string;
		busy?: boolean;
		error?: string;
		disabled?: boolean;
		disabledReason?: string;
		onconfirm: () => void;
		onclose?: (event: Event) => void;
	} = $props();
	const titleId = $props.id();
	const descriptionId = `${titleId}-description`;
</script>

<ModalShell
	bind:dialog
	labelledBy={titleId}
	describedBy={messages.length ? descriptionId : undefined}
	class="max-w-sm"
	backdropDisabled={busy}
	{onclose}
>
	<h2 id={titleId} class="text-center text-xl font-semibold">{title}</h2>
	{#if messages.length}
		<div id={descriptionId} class="mt-2 space-y-2 text-center text-sm text-(--bm-text-muted)">
			{#each messages as message}
				<p class="wrap-anywhere">{message}</p>
			{/each}
		</div>
	{/if}
	{#if disabledReason}
		<p class="mt-4 rounded-lg bg-(--bm-secondary) p-3 text-sm" role="status">{disabledReason}</p>
	{/if}
	{#if error}
		<p class="mt-4 rounded-lg bg-(--bm-danger)/10 p-3 text-sm text-(--bm-danger)" role="alert">{error}</p>
	{/if}
	<div class="mt-5 grid grid-cols-2 gap-2.5">
		<form method="dialog">
			<!-- svelte-ignore a11y_autofocus -->
			<button
				class="library-dialog-button w-full bg-(--bm-secondary) hover:brightness-110"
				disabled={busy}
				autofocus>Cancel</button
			>
		</form>
		<button
			type="button"
			class="library-dialog-button bg-(--bm-danger) text-(--bm-danger-text) hover:brightness-95"
			disabled={busy || disabled || Boolean(disabledReason)}
			onclick={onconfirm}
		>
			{busy ? busyLabel : confirmLabel}
		</button>
	</div>
</ModalShell>
