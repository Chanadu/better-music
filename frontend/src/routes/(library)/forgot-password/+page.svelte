<script lang="ts">
	import AuthShell from '$lib/components/auth/AuthShell.svelte';
</script>

<AuthShell title="Reset your password">
	<p class="grow text-base/relaxed text-(--bm-text-muted)">
		Contact your Better Music administrator for a temporary, single-use reset link.
	</p>

	{#snippet footer()}
		<a class="auth-link self-center" href="/login">Back to sign in</a>
	{/snippet}
</AuthShell>
