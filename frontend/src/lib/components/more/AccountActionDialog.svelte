<script lang="ts">
	import { tick } from 'svelte';
	import { online } from 'svelte/reactivity/window';
	import ModalShell from '$lib/components/common/ModalShell.svelte';
	import PasswordField from '$lib/components/auth/PasswordField.svelte';
	import FloatingField from '$lib/components/common/FloatingField.svelte';
	import { accountApi } from '$lib/scripts/api';

	type Action = 'email' | 'password' | 'delete';

	let dialog = $state<HTMLDialogElement>();
	const titleId = $props.id();
	let action = $state<Action>('email');
	let currentEmail = $state('');
	let email = $state('');
	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let shown = $state({ current: false, new: false, confirm: false });
	let busy = $state(false);
	let error = $state('');

	let valid = $derived(
		action === 'email' ? Boolean(email && email !== currentEmail && currentPassword)
		: action === 'password' ? Boolean(currentPassword && newPassword.length >= 8 && newPassword === confirmPassword)
		: Boolean(currentPassword),
	);

	let canSubmit = $derived(!busy && valid && online.current === true);

	export async function open(nextAction: Action, accountEmail = '') {
		if (online.current !== true) return;

		reset();
		action = nextAction;
		currentEmail = accountEmail;
		email = accountEmail;
		await tick();
		dialog?.showModal();
	}

	function reset() {
		if (busy) return;

		email = '';
		currentPassword = '';
		newPassword = '';
		confirmPassword = '';
		shown = { current: false, new: false, confirm: false };
		error = '';
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!canSubmit) return;
		busy = true;
		error = '';

		try {
			if (action === 'email') await accountApi.updateEmail({ email, password: currentPassword });
			else if (action === 'password') {
				await accountApi.updatePassword({ current_password: currentPassword, new_password: newPassword });
			} else await accountApi.delete({ password: currentPassword });

			location.assign('/login');
		} catch (value) {
			error = value instanceof Error ? value.message : 'Could not reach the server. Please try again.';
			busy = false;
		}
	}
</script>

<ModalShell bind:dialog labelledBy={titleId} class="max-w-md! border-0!" backdropDisabled={busy} onclose={reset}>
	<h2 id={titleId} class="text-xl font-semibold tracking-tight">
		{action === 'delete' ? 'Delete your account?' : `Change ${action}`}
	</h2>
	<p class="mt-2 text-sm text-(--bm-text-muted)">
		{action === 'delete' ?
			'This permanently deletes your library and account.'
		:	'You’ll be signed out after this change.'}
	</p>

	<form class="mt-5 grid grid-cols-1 gap-4" aria-busy={busy} onsubmit={submit}>
		{#if action === 'email'}
			<FloatingField label="New email">
				<input
					name="email"
					type="email"
					class="account-field"
					required
					autocomplete="email"
					bind:value={email}
				/>
			</FloatingField>
		{/if}

		<PasswordField
			slate
			label="Current password"
			bind:value={currentPassword}
			bind:shown={shown.current}
			validate={action === 'delete'}
		/>

		{#if action === 'password'}
			<PasswordField
				slate
				label="New password"
				minimumLength={8}
				bind:value={newPassword}
				bind:shown={shown.new}
				autocomplete="new-password"
			/>
			<PasswordField
				slate
				label="Confirm new password"
				minimumLength={8}
				bind:value={confirmPassword}
				bind:shown={shown.confirm}
				autocomplete="new-password"
				hint="Passwords must match"
			/>
		{/if}

		{#if error}
			<p class="rounded-lg bg-(--bm-danger)/10 p-3 text-sm text-(--bm-danger)" role="alert">{error}</p>
		{/if}

		<div class="mt-2 grid grid-cols-2 gap-2.5">
			<button
				type="button"
				class="library-dialog-button bg-(--bm-secondary) hover:brightness-110"
				disabled={busy}
				onclick={() => dialog?.close()}
			>
				Cancel
			</button>
			<button
				type="submit"
				class={[
					'library-dialog-button hover:brightness-95',
					action === 'delete' ?
						'bg-(--bm-danger) text-(--bm-danger-text)'
					:	'bg-(--bm-primary) text-(--bm-primary-text)',
				]}
				disabled={!canSubmit}
			>
				{busy ? 'Saving…'
				: action === 'delete' ? 'Delete account'
				: 'Save'}
			</button>
		</div>
	</form>
</ModalShell>
