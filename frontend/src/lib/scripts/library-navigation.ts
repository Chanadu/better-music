import { Disc3, Ellipsis, Headphones, House, UserRound } from '@lucide/svelte';
import { getReturnHref } from './navigation';

export const libraryDataId = 'more-library-data';
export const libraryDataHref = `/more#${libraryDataId}`;

export const destinations = [
	{ href: '/', label: 'Home', icon: House },
	{ href: '/albums', label: 'Albums', icon: Disc3 },
	{ href: '/artists', label: 'Artists', icon: UserRound },
	{ href: '/listen', label: 'Listen', icon: Headphones },
	{ href: '/more', label: 'More', icon: Ellipsis },
] as const;

export type TabHref = (typeof destinations)[number]['href'];

export function tabIndex(path: string) {
	return destinations.findIndex(({ href }) => href === path);
}

export function getActiveHref(url: URL) {
	if (url.pathname === '/artist') return '/artists';
	if (url.pathname !== '/album') return url.pathname;
	const previous = new URL(getReturnHref(url, '/albums'), url.origin).pathname;
	if (previous === '/artist') return '/artists';
	return tabIndex(previous) >= 0 ? previous : '/albums';
}
