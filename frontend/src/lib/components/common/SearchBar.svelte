<script lang="ts">
	import SearchIcon from '../icons/SearchIcon.svelte';

	let {
		placeholder = 'Search',
		value = $bindable(''),
		input = $bindable(),
		slate = false,
		onescape,
	}: {
		placeholder?: string;
		value?: string;
		input?: HTMLInputElement;
		slate?: boolean;
		onescape?: () => void;
	} = $props();
</script>

<div class={['relative w-full', !slate && 'pt-3']}>
	{#if !slate}
		<span class="bg-base-100 text-base-content/70 absolute top-1 left-3 z-10 px-1 text-xs leading-4 font-medium">
			Search
		</span>
	{/if}

	<label
		class={slate ?
			'flex h-11 w-full items-center gap-2 rounded-lg border-b-2 border-transparent bg-(--bm-secondary) px-3 text-(--bm-text) focus-within:border-(--bm-accent)'
		:	'input input-primary text-base-content w-full'}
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
			aria-label={slate ? placeholder : undefined}
			class={slate ?
				'min-w-0 grow border-0 bg-transparent p-0 text-inherit outline-none placeholder:text-(--bm-text-muted) focus:ring-0'
			:	'grow'}
			{placeholder}
			bind:value
		/>
	</label>
</div>
