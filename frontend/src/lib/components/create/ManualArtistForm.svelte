<script lang="ts">
	import FloatingField from '../common/FloatingField.svelte';

	let { name = $bindable('') }: { name?: string } = $props();
</script>

<FloatingField label="Artist name">
	<input name="artist-name" type="text" class="library-field" placeholder="Artist name" bind:value={name} />
</FloatingField>
