export function changedOptionalText(value: string, previous?: string | null): string | null | undefined {
	const trimmed = value.trim();
	return trimmed === (previous?.trim() ?? '') ? undefined : trimmed || null;
}
