<script lang="ts">
	import { LoaderCircle } from '@lucide/svelte';

	let { message, onretry }: { message: string; onretry: () => Promise<unknown> } = $props();
	let retrying = $state(false);
	let retryError = $state('');
	async function retry() {
		if (retrying) return;
		retrying = true;
		retryError = '';
		try {
			await onretry();
		} catch (error) {
			retryError = error instanceof Error ? error.message : 'Storage is still unavailable. Please try again.';
		} finally {
			retrying = false;
		}
	}
</script>

<div class="rounded-xl border border-(--bm-danger)/20 bg-(--bm-danger)/10 p-4" role="alert">
	<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<div class="min-w-0">
			<p class="text-sm font-semibold text-(--bm-danger)">Unable to save on this device</p>

			<p class="mt-1 text-sm leading-relaxed wrap-break-word text-(--bm-text-muted)">
				{retryError || message}
			</p>
		</div>

		<button
			type="button"
			class="library-dialog-button shrink-0 self-start bg-(--bm-secondary) text-(--bm-text) enabled:hover:brightness-110 sm:self-auto"
			disabled={retrying}
			onclick={retry}
		>
			{#if retrying}
				<LoaderCircle size={16} class="motion-safe:animate-spin" aria-hidden="true" />
			{/if}
			{retrying ? 'Trying…' : 'Try again'}
		</button>
	</div>
</div>
