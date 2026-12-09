<script lang="ts">
	import FloatingField from '../common/FloatingField.svelte';

	let { value = $bindable(''), expanded = false }: { value?: string; expanded?: boolean } = $props();
</script>

<FloatingField label={expanded ? 'Listening notes' : 'Notes (optional)'}>
	<textarea
		name="comment"
		class={['library-field resize-y', expanded ? 'min-h-36' : 'min-h-24']}
		placeholder="Add a note…"
		bind:value
	></textarea>
</FloatingField>
