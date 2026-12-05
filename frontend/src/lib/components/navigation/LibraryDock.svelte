<script lang="ts">
	import { BottomNav, BottomNavItem } from 'flowbite-svelte';
	import type { LibraryNavigationProps } from './LibraryNavigation.svelte';

	let { destinations, currentPath, activeHref }: LibraryNavigationProps = $props();
</script>

<BottomNav
	role="navigation"
	aria-label="Library"
	class={[
		'h-auto border-(--bm-text)/17! bg-(--bm-canvas)! lg:hidden',
		'pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]',
	]}
	classes={{ inner: 'grid-cols-5 max-w-152' }}
>
	{#each destinations as { href, label, icon: Icon } (href)}
		<BottomNavItem
			{href}
			data-sveltekit-preload-code="eager"
			data-sveltekit-noscroll
			btnName={label}
			active={false}
			data-active={activeHref === href ? 'true' : undefined}
			aria-current={currentPath === href ? 'page' : undefined}
			class="library-nav-focus min-h-(--library-dock-size) gap-1 px-0 text-(--bm-text-muted) hover:bg-transparent! hover:text-(--bm-accent) data-[active=true]:text-(--bm-accent)!"
			classes={{ span: 'text-[0.6875rem]/4 text-inherit!' }}
		>
			<Icon size={20} strokeWidth={1.75} aria-hidden="true" />
		</BottomNavItem>
	{/each}
</BottomNav>
