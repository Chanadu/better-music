<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { onDestroy } from 'svelte';
	import { page } from '$app/state';
	import { getCurrentUserId, resetPassword } from '$lib/scripts/auth';
	import AuthShell from './AuthShell.svelte';
	import AuthSubmit from './AuthSubmit.svelte';
	import NewPasswordFields from './NewPasswordFields.svelte';

	let password = $state('');
	let busy = $state(false);
	let complete = $state(false);
	let error = $state('');
	let hasToken = $derived(Boolean(page.url.searchParams.get('token')?.trim()));
	let newPasswords: NewPasswordFields | undefined = $state();
	let active = true;
	onDestroy(() => (active = false));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !hasToken) return;
		error = '';
		if (!newPasswords?.validate()) return;

		busy = true;
		const originalUrl = location.href;
		try {
			await resetPassword(password);
			if (!active || location.href !== originalUrl) return;
			password = '';
			complete = true;

			// The single-use token no longer needs to be in the current history entry.
			const cleanedUrl = new URL(originalUrl);
			cleanedUrl.searchParams.delete('token');
			replaceState(cleanedUrl, page.state);
		} catch (value) {
			error = value instanceof Error ? value.message : 'Could not reach the server. Please try again.';
		} finally {
			busy = false;
		}
	}
</script>

<AuthShell title={complete ? 'Password updated' : 'Choose a new password'}>
	{#if complete}
		<p role="status" class="flex grow items-start text-sm/relaxed text-(--bm-text-muted)">
			Password updated. Sign in to resume syncing your saved library.
		</p>
	{:else if !hasToken}
		<div class="flex grow flex-col gap-4">
			<p role="alert" class="auth-error">
				Open the single-use reset link from your administrator to choose a new password.
			</p>
			<a class="auth-link w-fit text-sm" href="/forgot-password">Request a reset link from your administrator</a>
		</div>
	{:else}
		<form class="flex grow flex-col" aria-busy={busy} onsubmit={submit}>
			<NewPasswordFields reset bind:this={newPasswords} bind:password />
			{#if error}<p class="auth-error mt-4" role="alert">{error}</p>{/if}
			<div class="mt-auto pt-7 sm:mt-0">
				<AuthSubmit label="Save password" pendingLabel="Saving password…" {busy} />
			</div>
		</form>
	{/if}

	{#snippet footer()}
		<a class="auth-link self-center" href="/login">Back to sign in</a>
		{#if getCurrentUserId() !== null}
			<a class="auth-link self-center" href="/" data-sveltekit-reload>Return to your saved library</a>
		{/if}
	{/snippet}
</AuthShell>
