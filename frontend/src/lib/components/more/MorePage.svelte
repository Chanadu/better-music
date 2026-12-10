<script lang="ts">
	import LibraryStats from './LibraryStats.svelte';
	import AppSettings from './AppSettings.svelte';
</script>

<div class="more-page w-full py-4 text-(--more-text) lg:pt-6 lg:pb-12">
	<h1 class="mb-5 text-3xl font-semibold tracking-tight lg:mb-8 lg:text-4xl">More</h1>
	<div class="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] lg:gap-12 xl:gap-16">
		<div>
			<h2 class="mb-4 text-xl font-semibold">Statistics</h2>
			<LibraryStats />
		</div>
		<AppSettings />
	</div>
</div>
