<script lang="ts">
	import ModalShell from './ModalShell.svelte';

	let {
		dialog = $bindable(),
		title,
		description,
		confirmLabel,
		disabledReason,
		onconfirm,
	}: {
		dialog?: HTMLDialogElement;
		title: string;
		description: string;
		confirmLabel: string;
		disabledReason?: string;
		onconfirm: () => Promise<void>;
	} = $props();
	const titleId = $props.id();
	const descriptionId = `${titleId}-description`;

	let deleting = $state(false);
	let error = $state('');

	function formatError(value: unknown) {
		const text = value instanceof Error ? value.message : 'Delete failed';
		return text.charAt(0).toUpperCase() + text.slice(1);
	}

	function handleClose() {
		if (!deleting) error = '';
	}

	async function confirm() {
		if (deleting || disabledReason) return;

		deleting = true;
		error = '';

		try {
			await onconfirm();
			dialog?.close();
		} catch (value) {
			console.error('Delete failed', value);
			error = formatError(value);
		} finally {
			deleting = false;
		}
	}
</script>

<ModalShell
	bind:dialog
	labelledBy={titleId}
	describedBy={descriptionId}
	class="max-w-sm"
	backdropDisabled={deleting}
	onclose={handleClose}
>
	<h2 id={titleId} class="text-center text-xl font-semibold">{title}</h2>
	<p id={descriptionId} class="mt-2 text-center text-sm wrap-anywhere text-(--bm-text-muted)">{description}</p>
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
				disabled={deleting}
				autofocus>Cancel</button
			>
		</form>
		<button
			type="button"
			class="library-dialog-button bg-(--bm-danger) text-(--bm-danger-text) hover:brightness-95"
			disabled={deleting || Boolean(disabledReason)}
			onclick={confirm}
		>
			{deleting ? 'Deleting...' : confirmLabel}
		</button>
	</div>
</ModalShell>
