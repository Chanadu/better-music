<script lang="ts">
	import EyeIcon from '../icons/EyeIcon.svelte';
	import EyeOffIcon from '../icons/EyeOffIcon.svelte';
	import LockIcon from '../icons/LockIcon.svelte';

	let {
		value = $bindable(''),
		shown = $bindable(false),
		autocomplete = 'current-password',
		minimumLength = 4,
		label,
		validate = true,
		auth = false,
		name = 'password',
		placeholder = 'password',
		hint,
		error,
		required = validate,
	}: {
		value?: string;
		shown?: boolean;
		autocomplete?: 'current-password' | 'new-password';
		minimumLength?: number;
		label: string;
		validate?: boolean;
		auth?: boolean;
		name?: string;
		placeholder?: string;
		hint?: string;
		error?: string;
		required?: boolean;
	} = $props();

	const id = $props.id();
	let message = $derived(
		error ||
			(validate && value && value.length < minimumLength ? `Enter at least ${minimumLength} characters.` : hint),
	);
</script>

<div class="flex w-full flex-col gap-1.5">
	<label for={id} class={auth ? 'auth-label' : 'text-sm font-medium text-(--bm-text-muted)'}>
		{label}
	</label>
	<div class={auth ? 'auth-control flex items-center pe-1' : 'account-field flex items-center gap-2'}>
		{#if !auth}<LockIcon class="h-[1em] opacity-50" />{/if}

		<input
			{id}
			{name}
			type={shown ? 'text' : 'password'}
			class={[
				'min-w-0 grow appearance-none border-0 bg-transparent p-0 shadow-none outline-none',
				auth && 'min-h-12 w-0 placeholder:text-(--bm-text-muted) focus-visible:outline-none',
			]}
			{placeholder}
			{required}
			minlength={validate ? minimumLength : undefined}
			aria-invalid={error ? true : undefined}
			aria-describedby={message ? `${id}-message` : undefined}
			{autocomplete}
			bind:value
		/>

		<button
			type="button"
			class={[
				'library-nav-focus grid shrink-0 place-items-center rounded-md text-(--bm-text-muted) hover:bg-current/10 hover:text-(--bm-text) active:bg-current/10',
				auth ? 'size-11' : 'size-8',
			]}
			aria-label={`${shown ? 'Hide' : 'Show'} ${auth ? label.toLowerCase() : 'password'}`}
			onclick={() => (shown = !shown)}
		>
			{#if shown}
				<EyeOffIcon class={auth ? 'size-5' : 'size-4'} />
			{:else}
				<EyeIcon class={auth ? 'size-5' : 'size-4'} />
			{/if}
		</button>
	</div>

	{#if message}
		<p
			id={`${id}-message`}
			class={error || (validate && message !== hint) ?
				'text-sm text-(--bm-danger)'
			:	'text-sm text-(--bm-text-muted)'}
		>
			{message}
		</p>
	{/if}
</div>
