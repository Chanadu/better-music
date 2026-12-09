<script lang="ts">
	import { X } from '@lucide/svelte';
	import { tick, type Snippet } from 'svelte';

	let {
		open = $bindable(false),
		openLabel,
		closeLabel,
		triggerSide = 'start',
		class: className,
		trigger,
		children,
	}: {
		open?: boolean;
		openLabel: string;
		closeLabel: string;
		triggerSide?: 'start' | 'end';
		class: string;
		trigger: Snippet;
		children: Snippet<[(event: KeyboardEvent) => void]>;
	} = $props();

	const trayId = $props.id();
	let button = $state<HTMLButtonElement>();
	let tray = $state<HTMLDivElement>();

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			if (!open) return;
			const selected = tray?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
			(selected ?? tray?.querySelector<HTMLButtonElement>('button'))?.focus({ preventScroll: true });
		} else {
			button?.focus({ preventScroll: true });
		}
	}

	function onEscape(event: KeyboardEvent) {
		if (open && event.key === 'Escape') {
			event.preventDefault();
			open = false;
			button?.focus({ preventScroll: true });
		}
	}
</script>

<div
	class={[
		'absolute inset-y-0 inset-e-0 transition-[width] duration-200 ease-out motion-reduce:transition-none',
		className,
	]}
>
	<div
		id={trayId}
		bind:this={tray}
		inert={!open}
		aria-hidden={!open}
		class={[
			'absolute inset-0 overflow-hidden rounded-lg border-b-2 border-transparent bg-(--bm-secondary) transition-opacity duration-200 ease-out focus-within:border-(--bm-accent) motion-reduce:transition-none',
			triggerSide === 'end' ? 'pe-11' : 'ps-11',
			open ? 'opacity-100' : 'pointer-events-none opacity-0',
		]}
	>
		{@render children(onEscape)}
	</div>
	<button
		type="button"
		bind:this={button}
		aria-label={open ? closeLabel : openLabel}
		aria-expanded={open}
		aria-controls={trayId}
		onclick={toggle}
		onkeydown={onEscape}
		class={[
			'absolute inset-y-0 grid min-w-11 place-items-center rounded-lg text-(--bm-primary) hover:text-(--bm-text) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--bm-accent)',
			triggerSide === 'end' ? 'inset-e-0' : 'inset-s-0',
			open ? 'w-11' : 'w-full',
		]}
	>
		<span
			class={[
				'col-start-1 row-start-1 transition-[opacity,scale] duration-200 motion-reduce:transition-none',
				open && 'scale-75 opacity-0',
			]}
			aria-hidden="true"
		>
			{@render trigger()}
		</span>
		<X
			size={19}
			aria-hidden="true"
			class={[
				'col-start-1 row-start-1 transition-[opacity,scale] duration-200 motion-reduce:transition-none',
				!open && 'scale-75 opacity-0',
			]}
		/>
	</button>
</div>
