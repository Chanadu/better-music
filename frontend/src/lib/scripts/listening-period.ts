import type { Album } from './types';

export const listeningPeriods = [
	{ value: 'all', label: 'All time' },
	{ value: 'year', label: 'This year' },
	{ value: 'month', label: 'This month' },
] as const;

export type ListeningPeriod = (typeof listeningPeriods)[number]['value'];

export function parseListeningPeriod(value: string | null): ListeningPeriod {
	return listeningPeriods.find((period) => period.value === value)?.value ?? 'all';
}

export function listenedInPeriod(album: Album, period: ListeningPeriod, now: Date) {
	if (!album.listened) return false;
	if (period === 'all') return true;
	if (!album.listened_at) return false;

	const date = new Date(album.listened_at.length === 10 ? `${album.listened_at}T00:00:00` : album.listened_at);
	return date.getFullYear() === now.getFullYear() && (period === 'year' || date.getMonth() === now.getMonth());
}
