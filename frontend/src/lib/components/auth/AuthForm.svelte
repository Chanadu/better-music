<script lang="ts">
	import { authenticate, type AuthMode } from '$lib/scripts/auth';
	import AuthSubmit from './AuthSubmit.svelte';
	import NewPasswordFields from './NewPasswordFields.svelte';
	import PasswordField from './PasswordField.svelte';

	let { mode }: { mode: AuthMode } = $props();
	let registering = $derived(mode === 'register');
	let email = $state('');
	let password = $state('');
	let busy = $state(false);
	let error = $state('');
	let newPasswords: NewPasswordFields | undefined = $state();
	const emailId = $props.id();

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		error = '';
		if (registering && !newPasswords?.validate()) return;

		busy = true;
		try {
			await authenticate(mode, email, password);
			location.assign('/');
		} catch (value) {
			error = value instanceof Error ? value.message : 'Could not reach the server. Please try again.';
			busy = false;
		}
	}
</script>

<form class="flex grow flex-col" aria-busy={busy} onsubmit={submit}>
	<div class="grid grid-cols-1 gap-4 sm:gap-5">
		<div class="grid grid-cols-1 gap-1.5">
			<label for={emailId} class="auth-label">Email address</label>
			<input
				id={emailId}
				class="auth-control pe-3.5"
				type={registering ? 'email' : 'text'}
				inputmode="email"
				name="email"
				placeholder="you@example.com"
				autocomplete="username"
				autocapitalize="none"
				spellcheck={false}
				required
				bind:value={email}
			/>
		</div>

		{#if registering}
			<NewPasswordFields bind:this={newPasswords} bind:password />
		{:else}
			<PasswordField
				auth
				label="Password"
				placeholder="Enter your password"
				bind:value={password}
				validate={false}
				required
			/>
			<a href="/forgot-password" class="auth-link w-fit text-sm">Forgot password?</a>
		{/if}

		{#if error}<p class="auth-error" role="alert">{error}</p>{/if}
	</div>

	<div class="mt-auto pt-7 sm:mt-0 sm:pt-8">
		<AuthSubmit
			label={registering ? 'Create account' : 'Sign in'}
			pendingLabel={registering ? 'Creating account…' : 'Signing in…'}
			{busy}
		/>
	</div>
</form>
