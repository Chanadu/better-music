<script lang="ts">
	import { tick } from 'svelte';
	import PasswordField from './PasswordField.svelte';

	let { password = $bindable(''), reset = false }: { password?: string; reset?: boolean } = $props();

	let confirm = $state('');
	let checked = $state(false);
	let fields: HTMLDivElement;
	const passwordHint = 'Use at least 8 characters, including a letter and a number.';
	let passwordError = $derived.by(() => {
		if (!checked) return undefined;
		const length = new TextEncoder().encode(password).length;
		if (length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return passwordHint;
		if (length >= 100) return 'This password is too long. Try a shorter one.';
	});
	let confirmError = $derived(checked && confirm !== password ? 'Passwords must match.' : undefined);

	export function validate() {
		checked = true;
		if (!passwordError && !confirmError) return true;
		void tick().then(() => fields.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus());
		return false;
	}
</script>

<div class="grid grid-cols-1 gap-4 sm:gap-5" bind:this={fields}>
	<PasswordField
		auth
		label={reset ? 'New password' : 'Password'}
		placeholder="Create a password"
		bind:value={password}
		autocomplete="new-password"
		validate={false}
		required
		hint={passwordHint}
		error={passwordError}
	/>
	<PasswordField
		auth
		label="Confirm password"
		name="confirm-password"
		placeholder="Confirm your password"
		bind:value={confirm}
		autocomplete="new-password"
		validate={false}
		required
		error={confirmError}
	/>
</div>
