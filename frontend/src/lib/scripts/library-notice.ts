import { createContext } from 'svelte';

export type LibraryNotice = {
	kind: 'success' | 'info' | 'error';
	title: string;
	detail?: string;
	album?: { title: string; coverUrl?: string };
	pathname?: string;
};

export const [getLibraryNotice, setLibraryNotice] = createContext<(notice: LibraryNotice) => () => void>();
