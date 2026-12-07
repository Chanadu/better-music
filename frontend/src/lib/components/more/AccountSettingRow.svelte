<script lang="ts">
	import type { Mail } from '@lucide/svelte';
	import SettingRow from './SettingRow.svelte';

	let {
		title,
		description,
		actionLabel,
		icon,
		tone = 'primary',
		disabled,
		onclick,
	}: {
		title: string;
		description: string;
		actionLabel: string;
		icon: typeof Mail;
		tone?: 'primary' | 'accent' | 'error';
		disabled: boolean;
		onclick: () => void;
	} = $props();
</script>

<SettingRow {title} {description} {icon} {tone}>
	<button
		type="button"
		class="more-inline-action"
		class:more-action-danger={tone === 'error'}
		aria-label={actionLabel === 'Change' ? `Change ${title.toLowerCase()}` : undefined}
		{onclick}
		{disabled}
	>
		{actionLabel}
	</button>
</SettingRow>
