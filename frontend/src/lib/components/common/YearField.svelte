<script lang="ts">
	import FloatingField from './FloatingField.svelte';

	let { value = $bindable(''), valid = $bindable(true) }: { value?: string; valid?: boolean } = $props();

	const fieldId = $props.id();
	let yearValid = $derived(
		value === '' ||
			(value.length === 4 &&
				[...value].every(isDigit) &&
				Number(value) >= 1000 &&
				Number(value) <= new Date().getFullYear()),
	);

	$effect(() => {
		valid = yearValid;
	});

	function isDigit(character: string) {
		return character >= '0' && character <= '9';
	}

	function cleanYear(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		value = [...input.value].filter(isDigit).join('').slice(0, 4);
		input.value = value;
	}
</script>

<div class="grid content-start gap-1.5">
	<FloatingField label="Release year">
		<input
			name="year"
			type="text"
			inputmode="numeric"
			maxlength="4"
			class="library-field aria-invalid:border-(--bm-danger)"
			aria-invalid={!yearValid}
			aria-describedby={!yearValid ? `${fieldId}-error` : undefined}
			placeholder="YYYY"
			{value}
			oninput={cleanYear}
		/>
	</FloatingField>
	<span
		id={`${fieldId}-error`}
		class={['min-h-4 text-xs leading-4 text-(--bm-danger)', yearValid && 'invisible']}
		aria-hidden={yearValid}
	>
		Use 1000–{new Date().getFullYear()}.
	</span>
</div>
