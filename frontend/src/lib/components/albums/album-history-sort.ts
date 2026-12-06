export const historyColumns = [
	{ label: 'Album', value: 'album', ascending: true },
	{ label: 'Artist', value: 'artist', ascending: true },
	{ label: 'Rating', value: 'rating', ascending: false },
	{ label: 'Listened on', value: 'listened', ascending: false },
] as const;

export type HistorySort = (typeof historyColumns)[number]['value'];

export function selectHistorySort(sort: HistorySort | 'added', reversed: boolean, column: HistorySort) {
	return { sort: column, reversed: sort === column && !reversed };
}
