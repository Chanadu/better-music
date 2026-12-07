import type { VirtualItem } from '@tanstack/svelte-virtual';
import type { TabHref } from './library-navigation';

export type LibraryScrollPosition = {
	top: number;
	measurements?: { width: number; rows: VirtualItem[] };
};

export type LibraryScrollPositions = Partial<Record<TabHref, LibraryScrollPosition>>;
export const libraryScrollContext = Symbol('library scroll position');
