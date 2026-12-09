<script lang="ts">
	let { label, children }: { label: string; children: import('svelte').Snippet } = $props();
</script>

<label class="grid min-w-0 gap-1.5 text-sm font-medium text-(--bm-text-muted)">
	<span>{label}</span>
	{@render children()}
</label>
