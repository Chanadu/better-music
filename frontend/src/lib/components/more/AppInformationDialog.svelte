<script lang="ts">
	import ModalShell from '$lib/components/common/ModalShell.svelte';
	import MusicIcon from '$lib/components/icons/MusicIcon.svelte';
	import GitHubIcon from '$lib/components/icons/GitHubIcon.svelte';
	import AlbumIcon from '$lib/components/icons/AlbumIcon.svelte';
	import StarIcon from '$lib/components/icons/StarIcon.svelte';
	import SyncIcon from '$lib/components/icons/SyncIcon.svelte';
	import DownloadIcon from '$lib/components/icons/DownloadIcon.svelte';

	let dialog = $state<HTMLDialogElement>();
	const titleId = $props.id();

	const features = [
		{ icon: AlbumIcon, title: 'Your library', description: 'Albums and artists, from Spotify or added by you.' },
		{ icon: StarIcon, title: 'Every listen', description: 'Keep ratings, notes, dates, and listening stats.' },
		{ icon: SyncIcon, title: 'Ready offline', description: 'Save edits offline and sync when you reconnect.' },
		{ icon: DownloadIcon, title: 'Make it yours', description: 'Back up your library with JSON export.' },
	];

	export function open() {
		dialog?.showModal();
	}
</script>

<ModalShell bind:dialog labelledBy={titleId} class="max-w-xl!">
	<header class="flex items-center gap-4">
		<div
			class="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-(--bm-secondary) text-(--bm-primary)"
		>
			<MusicIcon class="size-7" />
		</div>
		<div>
			<h2 id={titleId} class="text-2xl font-semibold tracking-tight">Better Music</h2>
		</div>
	</header>

	<p class="mt-5 text-sm leading-relaxed text-(--bm-text-muted)">
		A home for your music journey. Queue your next discovery, remember your favorite listens, and build a personal
		library at your own pace.
	</p>
	<p class="mt-2 text-xs text-(--bm-text-muted)">Self-hosted. Built for desktop and mobile.</p>

	<div class="mt-6 grid grid-cols-2">
		{#each features as feature, index}
			<div
				class={`relative flex gap-3 py-4 ${index % 2 === 0 ? 'pr-3 after:absolute after:inset-y-4 after:right-0 after:w-px after:bg-(--bm-border) sm:pr-4' : 'pl-3 sm:pl-4'} ${index < 2 ? 'before:absolute before:inset-x-8 before:bottom-0 before:h-px before:bg-(--bm-border)' : ''}`}
			>
				<feature.icon class="mt-0.5 size-5 shrink-0 text-(--bm-primary)" />
				<div>
					<h3 class="text-sm font-bold">{feature.title}</h3>
					<p class="mt-1 text-xs leading-relaxed text-(--bm-text-muted)">{feature.description}</p>
				</div>
			</div>
		{/each}
	</div>

	<div
		class="relative flex items-center justify-between gap-4 py-3 pr-8 pl-8 before:absolute before:inset-x-8 before:top-0 before:h-px before:bg-(--bm-border) sm:pr-16"
	>
		<div class="max-w-xs min-w-0">
			<h3 class="text-sm font-bold">Find us on GitHub</h3>
			<p class="mt-1 text-xs leading-relaxed text-(--bm-text-muted)">
				Source code, documentation, and issue reporting.
			</p>
			<p class="mt-2 text-xs font-medium break-all text-(--bm-primary)">Chanadu/better-music</p>
		</div>
		<a
			class="hover-lift flex size-20 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--bm-accent)"
			href="https://github.com/Chanadu/better-music"
			target="_blank"
			rel="noopener noreferrer"
			aria-label="Open Better Music on GitHub (opens in a new tab)"
			title="Open on GitHub"
		>
			<GitHubIcon class="size-16" />
		</a>
	</div>

	<div class="mt-6 flex justify-end">
		<button
			type="button"
			class="library-dialog-button bg-(--bm-primary) px-7 text-(--bm-primary-text) hover:brightness-95"
			onclick={() => dialog?.close()}>Close</button
		>
	</div>
</ModalShell>
