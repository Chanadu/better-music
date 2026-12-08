<script lang="ts">
	let { comment }: { comment?: string | null } = $props();
</script>

{#if comment?.trim()}
	<section class="mt-4 sm:mt-5">
		<h2 class="mb-2 text-lg font-semibold sm:text-xl">Your notes</h2>
		<p
			class="border-l-3 border-(--bm-warm-accent) pl-4 text-base leading-relaxed wrap-break-word whitespace-pre-wrap sm:text-lg lg:border-(--bm-accent)"
		>
			{comment}
		</p>
	</section>
{/if}
