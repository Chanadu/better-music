<script lang="ts">
	import AuthShell from '$lib/components/auth/AuthShell.svelte';

	const supportEmail = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim();
</script>

<AuthShell title="Reset your password">
	<div class="grow space-y-4 text-base/relaxed text-(--bm-text-muted)">
		<p>Ask your Better Music administrator for a temporary, single-use reset link.</p>
		{#if supportEmail}
			<a
				class="auth-link inline-block break-all"
				href={`mailto:${encodeURIComponent(supportEmail).replace('%40', '@')}`}>{supportEmail}</a
			>
		{/if}
	</div>

	{#snippet footer()}
		<a class="auth-link self-center" href="/login">Back to sign in</a>
	{/snippet}
</AuthShell>
