import Fuse, { type IFuseOptions } from 'fuse.js';

export function createLibrarySearch<T>(items: T[], keys: NonNullable<IFuseOptions<T>['keys']>) {
	const index = new Fuse(items, { keys, threshold: 0.34, ignoreLocation: true, shouldSort: true });

	return (query: string) => {
		const trimmed = query.trim();
		return trimmed ? index.search(trimmed).map(({ item }) => item) : items.slice();
	};
}
