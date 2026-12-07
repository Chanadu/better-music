export const historyColumns = [
	{ label: 'Album', value: 'album', ascending: true },
	{ label: 'Artist', value: 'artist', ascending: true },
	{ label: 'Rating', value: 'rating', ascending: false },
	{ label: 'Listened on', shortLabel: 'Date', value: 'listened', ascending: false },
] as const;

export type HistorySort = (typeof historyColumns)[number]['value'];
