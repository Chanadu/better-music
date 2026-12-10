<script lang="ts">
	import SearchIcon from '../icons/SearchIcon.svelte';

	let {
		placeholder = 'Search',
		value = $bindable(''),
		input = $bindable(),
		onescape,
	}: {
		placeholder?: string;
		value?: string;
		input?: HTMLInputElement;
		onescape?: () => void;
	} = $props();
</script>

<div class="relative w-full">
	<label
		class="flex h-11 w-full items-center gap-2 rounded-lg border-b-2 border-transparent bg-(--bm-secondary) px-3 text-(--bm-text) focus-within:border-(--bm-accent)"
	>
		<SearchIcon class="h-4 w-4 shrink-0" />

		<input
			name="search"
			type="search"
			bind:this={input}
			onkeydown={(event) => {
				if (event.key === 'Escape' && onescape) {
					event.preventDefault();
					onescape();
				}
			}}
			aria-label={placeholder}
			class="min-w-0 grow border-0 bg-transparent p-0 text-inherit outline-none placeholder:text-(--bm-text-muted) focus:ring-0"
			{placeholder}
			bind:value
		/>
	</label>
</div>
