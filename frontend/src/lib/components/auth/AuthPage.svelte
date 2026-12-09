<script lang="ts">
	import AuthForm from './AuthForm.svelte';
	import AuthShell from './AuthShell.svelte';
	import { getCurrentUserId, type AuthMode } from '$lib/scripts/auth';

	let { mode, checking = false }: { mode: AuthMode; checking?: boolean } = $props();
	let signingIn = $derived(mode === 'login');
	let hasSavedAccount = $derived(signingIn && !checking && getCurrentUserId() !== null);
</script>

<AuthShell title={signingIn ? 'Sign in' : 'Create account'}>
	{#if checking}
		<p role="status" class="text-sm text-(--bm-text-muted)">Checking your session…</p>
	{:else}
		{#if hasSavedAccount}
			<p class="mb-5 text-sm/relaxed text-(--bm-text-muted)">
				Sign in with the account that owns the library saved on this device.
			</p>
		{/if}
		<AuthForm {mode} />
	{/if}

	{#snippet footer()}
		{#if !checking}
			{#if hasSavedAccount}
				<a class="auth-link self-center" href="/" data-sveltekit-reload>Return to your saved library</a>
			{:else if signingIn}
				<p>New to Better Music? <a class="auth-link" href="/create-account">Create an account</a></p>
			{:else}
				<p>Already have an account? <a class="auth-link" href="/login">Sign in</a></p>
			{/if}
		{/if}
	{/snippet}
</AuthShell>
