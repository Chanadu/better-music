<script lang="ts">
	import { AudioLines } from '@lucide/svelte';
	import { Sidebar, SidebarGroup } from 'flowbite-svelte';
	import type { LibraryNavigationProps } from './LibraryNavigation.svelte';

	let { destinations, currentPath, activeHref }: LibraryNavigationProps = $props();
</script>

<nav
	aria-label="Library"
	class={[
		'sticky top-0 hidden h-dvh overflow-y-auto border-e border-(--bm-text)/17 bg-(--bm-canvas) lg:block',
		'pt-[max(1.75rem,env(safe-area-inset-top))] pr-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(0.875rem,env(safe-area-inset-left))]',
	]}
>
	<Sidebar
		alwaysOpen
		backdrop={false}
		isSingle={false}
		position="static"
		role="presentation"
		class="w-full bg-transparent!"
		classes={{ div: 'overflow-visible bg-transparent! p-0' }}
	>
		<a
			href="/"
			class="library-nav-focus mb-5.5 flex items-center gap-2.5 p-2 text-[0.9375rem] font-[650] text-(--bm-text)"
		>
			<AudioLines class="text-(--bm-accent)" size={21} aria-hidden="true" />
			<span>Better Music</span>
		</a>

		<SidebarGroup class="grid gap-1">
			{#each destinations as { href, label, icon: Icon } (href)}
				<li>
					<a
						{href}
						aria-current={currentPath === href ? 'page' : undefined}
						class={[
							'flex min-h-10.5 items-center gap-3 rounded-[0.4375rem] px-3 text-sm',
							'library-nav-focus hover:bg-(--bm-nav-active) hover:text-(--bm-accent)',
							activeHref === href ? 'bg-(--bm-nav-active) text-(--bm-accent)' : 'text-(--bm-text)',
						]}
					>
						<Icon size={20} strokeWidth={1.75} aria-hidden="true" />
						<span>{label}</span>
					</a>
				</li>
			{/each}
		</SidebarGroup>
	</Sidebar>
</nav>
