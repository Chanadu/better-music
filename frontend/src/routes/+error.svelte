<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { Disc3 } from '@lucide/svelte';

	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{missing ? 'Page not found' : 'Could not open page'} · Better Music</title>
</svelte:head>

<main class="grid min-h-dvh place-items-center bg-(--bm-canvas) p-6 text-(--bm-text)">
	<div class="grid w-full max-w-md justify-items-start gap-4">
		<p class="flex items-center gap-2 text-sm font-semibold text-(--bm-primary)">
			<Disc3 size={22} aria-hidden="true" />
			Better Music
		</p>
		<h1 class="text-3xl font-semibold tracking-tight">{missing ? 'Page not found' : 'Could not open this page'}</h1>
		<p class="text-(--bm-text-muted)">
			{missing ?
				'The address may have changed. You can return to your library from Home.'
			:	'Try opening your library again from Home.'}
		</p>
		<a
			class="library-nav-focus inline-flex min-h-11 items-center rounded-lg bg-(--bm-primary) px-4 text-sm font-semibold text-(--bm-primary-text) hover:bg-(--bm-accent)"
			href="/">Return to Home</a
		>
	</div>
</main>
