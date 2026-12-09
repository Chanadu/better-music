<script lang="ts">
	import EyeIcon from '../icons/EyeIcon.svelte';
	import EyeOffIcon from '../icons/EyeOffIcon.svelte';
	import LockIcon from '../icons/LockIcon.svelte';

	let {
		value = $bindable(''),
		shown = $bindable(false),
		autocomplete = 'current-password',
		hint,
		minimumLength = 4,
		label,
		validate = true,
		slate = false,
	}: {
		value?: string;
		shown?: boolean;
		autocomplete?: 'current-password' | 'new-password';
		hint?: string;
		minimumLength?: number;
		label?: string;
		validate?: boolean;
		slate?: boolean;
	} = $props();
</script>

<div class="flex w-full flex-col gap-1.5">
	{#if slate && label}<span class="text-sm font-medium text-(--bm-text-muted)">{label}</span>{/if}
	<label
		class={slate ? 'account-field flex items-center gap-2' : 'input w-full'}
		class:validator={validate && !slate}
	>
		<LockIcon class="h-[1em] opacity-50" />

		<input
			type={shown ? 'text' : 'password'}
			name="password"
			class={slate ?
				'min-w-0 grow appearance-none border-0 bg-transparent p-0 shadow-none outline-none'
			:	undefined}
			placeholder="password"
			required={validate}
			minlength={validate ? minimumLength : undefined}
			aria-label={label}
			{autocomplete}
			bind:value
		/>

		<button
			type="button"
			class="btn hover-lift btn-square btn-ghost btn-xs swap swap-rotate"
			class:swap-active={shown}
			aria-label={shown ? 'Hide password' : 'Show password'}
			onclick={() => (shown = !shown)}
		>
			<EyeIcon class="swap-off h-4 w-4" />
			<EyeOffIcon class="swap-on h-4 w-4" />
		</button>
	</label>

	{#if validate && slate && value && value.length < minimumLength}
		<p class="text-xs text-(--bm-danger)">Enter at least {minimumLength} characters.</p>
	{:else if validate && !slate}
		<div class="validator-hint hidden w-full">{hint ?? `Enter at least ${minimumLength} characters`}</div>
	{/if}
</div>
