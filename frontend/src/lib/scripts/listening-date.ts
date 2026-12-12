export function listeningDate(value?: string | null): Date {
	if (!value) return new Date(NaN);
	return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
}

export function listeningDateInput(value?: string | null): string {
	const date = listeningDate(value);
	if (Number.isNaN(date.getTime())) return '';

	const year = String(date.getFullYear()).padStart(4, '0');
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}
