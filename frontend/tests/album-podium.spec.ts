import { expect, test, type Locator } from '@playwright/test';
import type { AlbumPodium } from '../src/lib/scripts/generated/api';
import { albums, bounds, mockLibrary, openAlbums } from './support/library';

test('the drag preview stays aligned when grabbing the center or edge of a row', async ({ page }) => {
	const { row } = await openAlbums(page);
	const preview = page.locator('[data-podium-drag-preview]:visible');
	const box = await bounds(row);

	for (const fraction of [0.5, 0.9]) {
		const x = box.x + box.width * fraction;
		const y = box.y + box.height / 2;
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x - 30, y - 55, { steps: 12 });

		await expect(preview).toBeVisible();
		await expect(preview).toHaveText('T');
		await expect
			.poll(async () => {
				const card = await bounds(preview);
				return Math.abs(card.x + card.width / 2 - (x - 30));
			})
			.toBeLessThanOrEqual(3);
		const card = await bounds(preview);
		expect(Math.abs(card.y + card.height + 10 - (y - 55))).toBeLessThanOrEqual(3);

		await page.keyboard.press('Escape');
		await page.mouse.up();
		await expect(preview).toBeHidden();
	}
});

test('podium highlights clear when leaving, canceling, or dropping', async ({ page }) => {
	const { row, podium, first } = await openAlbums(page);
	const start = await bounds(row);
	const target = await bounds(first);
	const highlighted = podium.locator('[data-podium-targeted]');
	const third = podium.getByRole('listitem', { name: 'Spot 3' });
	expect(target.y).toBeLessThan((await bounds(third)).y);

	for (const end of ['leave', 'escape', 'blur', 'drop']) {
		await page.mouse.move(start.x + 35, start.y + start.height / 2);
		await page.mouse.down();
		await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 20 });
		await expect(first).toHaveAttribute('data-podium-targeted', 'true');
		await expect(highlighted).toHaveCount(1);
		expect(await first.evaluate((spot) => getComputedStyle(spot, '::after').borderTopStyle)).toBe('solid');
		expect(await third.evaluate((base) => getComputedStyle(base, '::after').borderTopStyle)).toBe('dashed');

		if (end === 'leave') {
			await page.mouse.move(target.x, target.y - 10);
			await expect(highlighted).toHaveCount(0);
		}
		if (end === 'escape') await page.keyboard.press('Escape');
		if (end === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')));
		await page.mouse.up();

		await expect(highlighted).toHaveCount(0);
		await expect.poll(() => third.evaluate((spot) => getComputedStyle(spot, '::after').opacity)).toBe('0');
		await expect(first.getByRole('link', { name: end === 'drop' ? /Fourth Album/ : /First Album/ })).toBeVisible();
	}
	const placed = first.getByRole('link', { name: /Fourth Album/ });
	const cover = await bounds(placed);
	const history = page.getByRole('region', { name: 'Listening history' });
	const listRow = await bounds(history.getByRole('link', { name: /First Album/ }));
	await page.mouse.move(cover.x + cover.width / 2, cover.y + 30);
	await page.mouse.down();
	await page.mouse.move(cover.x + cover.width / 2, cover.y + 42, { steps: 3 });
	const removalHighlight = history.locator('[data-podium-removal-highlight]');
	await expect(removalHighlight).toBeVisible();
	const podiumBounds = await bounds(podium);
	expect((await bounds(removalHighlight)).y - (podiumBounds.y + podiumBounds.height)).toBeGreaterThanOrEqual(12);
	await expect(removalHighlight).toHaveCSS('border-top-style', 'dashed');
	await expect(removalHighlight).toHaveCSS('border-top-width', '2px');
	await page.mouse.move(listRow.x + 40, listRow.y + listRow.height / 2, { steps: 18 });
	await expect(history).toHaveAttribute('data-podium-removal', 'targeted');
	await expect(removalHighlight).toHaveCSS('border-top-style', 'solid');
	await expect(removalHighlight).toHaveCSS('border-top-width', '2px');
	await expect(removalHighlight).toHaveCSS('pointer-events', 'none');

	await page.mouse.up();
	await expect(first.getByRole('link')).toHaveCount(0);
	await expect(first.getByText('Empty spot')).toHaveCount(0);
	const placeholder = await bounds(first.locator('[data-podium-cover]'));
	const base = await bounds(first.locator('[data-podium-base]'));
	expect(base.y - (placeholder.y + placeholder.height)).toBeGreaterThanOrEqual(16);
	await expect(history).not.toHaveAttribute('data-podium-removal');
	await expect(history.getByRole('link', { name: /Fourth Album/ })).toBeVisible();

	await page.setViewportSize({ width: 390, height: 1000 });
	await page.getByRole('button', { name: 'Sort albums', exact: true }).click();
	await expect(page.getByRole('group', { name: 'Album sorting' })).toBeVisible();
	await expect(page.getByText('Reset podium', { exact: true })).toHaveCount(0);
});

test.describe('on a touchscreen', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test('tapping an empty podium slot opens a searchable album picker and saves the choice', async ({ page }) => {
		const { podium } = await openAlbums(page, [
			albums[0],
			{ ...albums[1], rating: null },
			{ ...albums[3], rating: null },
		]);
		const spot = podium.getByRole('listitem', { name: 'Spot 2' });
		await spot.getByRole('button', { name: 'Choose album for spot 2' }).tap();
		const picker = page.getByRole('dialog', { name: 'Choose album for spot 2' });
		const search = picker.getByRole('searchbox', { name: 'Search listened albums' });
		await expect(search).toBeFocused();
		await search.fill('no matching record');
		await expect(picker.getByRole('status')).toContainText('No listened albums match');
		await search.fill('Second Album');
		await picker.getByRole('button', { name: /Second Album/ }).tap();
		await expect(picker).toBeHidden();
		await expect(spot.getByRole('link', { name: /Second Album/ })).toBeVisible();
		await page.reload();
		await expect(spot.getByRole('link', { name: /Second Album/ })).toBeVisible();
	});

	test('holding a row starts a drag and tapping still opens the album', async ({ page, context }) => {
		const { row, podium, first } = await openAlbums(page);
		const list = page.getByRole('region', { name: 'Listening history' });
		const podiumBounds = await bounds(podium);
		expect((await bounds(list)).y - (podiumBounds.y + podiumBounds.height)).toBeGreaterThanOrEqual(12);
		const preview = page.locator('[data-podium-drag-preview]:visible');
		for (const source of [row, first.getByRole('link')]) {
			const canceled = await source.evaluate((link) => {
				const menu = new PointerEvent('contextmenu', { pointerType: 'touch', bubbles: true, cancelable: true });
				return !link.dispatchEvent(menu);
			});
			expect(canceled).toBe(true);
		}

		const cover = await bounds(first.locator('[data-podium-cover]'));
		await page.mouse.move(cover.x + cover.width / 2, cover.y + cover.height / 2);
		await page.mouse.down();
		await expect(first).not.toHaveAttribute('data-podium-targeted');
		expect(cover.y - (await bounds(first)).y).toBeGreaterThan(2);
		expect(await first.evaluate((spot) => getComputedStyle(spot, '::after').borderTopWidth)).toBe('1px');
		await page.mouse.move(1, 1);
		await page.keyboard.press('Escape');
		await page.mouse.up();

		const client = await context.newCDPSession(page);
		const start = await bounds(row);
		const target = await bounds(first);
		const from = { x: start.x + start.width / 2, y: start.y + start.height / 2 };
		const to = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
		await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
		await expect(preview).toBeVisible();
		await client.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: [{ x: from.x - 65, y: from.y }],
		});
		await expect(preview).toBeVisible();
		await expect(page).toHaveURL(/\/albums$/);
		for (let step = 1; step <= 12; step++) {
			await client.send('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x: from.x + ((to.x - from.x) * step) / 12, y: from.y + ((to.y - from.y) * step) / 12 }],
			});
		}
		await expect(first).toHaveAttribute('data-podium-targeted', 'true');
		const outline = await first.evaluate((spot) => {
			const { borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth, inset, pointerEvents } =
				getComputedStyle(spot, '::after');
			return [borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth, inset, pointerEvents];
		});
		expect(outline).toEqual(['2px', '2px', '2px', '2px', '0px', 'none']);
		await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		const placed = first.getByRole('link', { name: /Fourth Album/ });
		await expect(placed).toBeVisible();
		await expect(page.getByRole('status').filter({ hasText: /Saving podium|Album placed in spot/ })).toHaveCount(0);

		await placed.tap();
		await expect(page).toHaveURL(/\/album\?id=/);
	});
});

test('the list stays readable as the podium fades', async ({ page }) => {
	const library = [
		...albums,
		...Array.from({ length: 16 }, (_, index) => ({
			...albums[3],
			id: `00000000-0000-4000-8000-${String(index + 300).padStart(12, '0')}`,
			title: `Album ${index + 1}`,
			rating: 1,
		})),
	];
	const { row, podium, first } = await openAlbums(page, library);
	const base = first.locator('[data-podium-base]');
	const podiumBounds = await bounds(podium);

	await expect(first.locator('[data-podium-cover]')).toHaveText('T');
	await expect(row.getByText('T', { exact: true })).toBeVisible();
	await expect(base).toHaveCSS('opacity', '1');
	await expect(row).toHaveCSS('opacity', '1');
	await page.evaluate((y) => window.scrollTo(0, y), podiumBounds.y + podiumBounds.height / 2);
	const opacity = (element: Locator) => element.evaluate((node) => Number(getComputedStyle(node).opacity));
	await expect.poll(() => opacity(base)).toBeLessThan(0.51);
	expect(await opacity(base)).toBeGreaterThan(0.49);
	await expect(row).toHaveCSS('opacity', '1');

	await page.evaluate((y) => window.scrollTo(0, y), Math.ceil(podiumBounds.y + podiumBounds.height));
	await expect(base).toHaveCSS('opacity', '0');
	await expect(row).toHaveCSS('opacity', '1');
});

test('a drag from deep in the list auto-scrolls to the podium without fading the targets', async ({ page }) => {
	const library = [
		...albums,
		...Array.from({ length: 30 }, (_, index) => ({
			...albums[3],
			id: `00000000-0000-4000-8000-${String(index + 200).padStart(12, '0')}`,
			title: `Queued test album ${index + 1}`,
			rating: 1,
		})),
	];
	const { podium, first } = await openAlbums(page, library);
	const source = page
		.getByRole('region', { name: 'Listening history' })
		.getByRole('link', { name: /Queued test album 30/ });
	await expect(source).toHaveCount(0);
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await expect(source).toBeInViewport();
	const scrollTop = () => page.evaluate(() => window.scrollY);
	await expect.poll(scrollTop).toBeGreaterThan(500);

	const start = await bounds(source);
	await page.mouse.move(start.x + 40, start.y + start.height / 2);
	await page.mouse.down();
	await page.mouse.move(start.x + 40, 20, { steps: 24 });
	const preview = page.locator('[data-podium-drag-preview]:visible');
	await expect(preview).toBeVisible();
	await expect(podium).toHaveCSS('--album-scroll', '0');
	await expect.poll(scrollTop, { timeout: 10000 }).toBe(0);
	await expect(source).toBeAttached();

	const target = await bounds(first);
	await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 12 });
	await expect(first).toHaveAttribute('data-podium-targeted', 'true');
	await page.mouse.up();
	const placed = first.getByRole('link', { name: /Queued test album 30/ });
	await expect(placed).toBeVisible();
	await expect(placed).toHaveAttribute('aria-keyshortcuts', '1 2 3 Delete');

	const cover = await bounds(placed.locator('[data-podium-cover]'));
	const history = page.getByRole('region', { name: 'Listening history' });
	const list = await bounds(history);
	const viewport = page.viewportSize()!;
	expect(list.height).toBeGreaterThan(viewport.height);

	await page.mouse.move(cover.x + cover.width / 2, cover.y + cover.height / 2);
	await page.mouse.down();
	await page.mouse.move(list.x + list.width / 2, list.y + 30, { steps: 20 });
	await expect(history).toHaveAttribute('data-podium-removal', 'targeted');
	const highlight = history.locator('[data-podium-removal-highlight]');
	expect((await bounds(highlight)).height).toBeLessThanOrEqual(viewport.height);
	const surface = history.locator('[data-podium-removal-surface]');
	const hoveredRows = history.getByRole('link');
	for (const index of [0, 2, 4]) {
		const row = await bounds(hoveredRows.nth(index));
		const x = row.x + row.width / 2;
		const y = row.y + row.height / 2;
		await page.mouse.move(x, y);
		expect(
			await surface.evaluate((element, point) => document.elementFromPoint(point.x, point.y) === element, {
				x,
				y,
			}),
		).toBe(true);
		await expect(history).toHaveAttribute('data-podium-removal', 'targeted');
	}

	await page.mouse.up();
	await expect(first.getByRole('link')).toHaveCount(0);
	await expect(first.getByText('Empty spot')).toHaveCount(0);
	await expect(surface).toHaveCSS('pointer-events', 'none');
	await expect(surface).toHaveCSS('transition-duration', '0.15s');
	await expect(surface).toHaveCSS('opacity', '0');
});

test('a failed podium save appears inline and can be retried', async ({ page }) => {
	const { row, first } = await openAlbums(page);
	let fail = true;
	await page.route('**/api/account/album-podium', async (route) => {
		if (route.request().method() !== 'PUT' || !fail) return route.fallback();
		fail = false;
		await route.fulfill({ status: 503, json: { detail: 'Could not save the podium.' } });
	});

	await row.press('1');
	const alert = page.getByRole('alert').filter({ hasText: 'Could not save the podium.' });
	await expect(alert).toBeVisible();
	await expect(page.locator(':popover-open').getByRole('alert')).toHaveCount(0);
	await alert.getByRole('button', { name: 'Retry' }).click();
	await expect(first.getByRole('link', { name: /Fourth Album/ })).toBeVisible();
	await expect(alert).toHaveCount(0);
});

test('clearing a search with no matches restores the list without changing the podium', async ({ page }) => {
	const { first, podium } = await openAlbums(page);
	const search = page.getByRole('searchbox', { name: 'Search albums' });
	const history = page.getByRole('region', { name: 'Listening history' });

	await search.fill('zzzzzzzz');
	await expect(page.getByRole('heading', { name: 'No albums found' })).toBeVisible();
	await expect(history).toHaveCount(0);
	await expect(podium).toHaveCount(0);

	await page.getByRole('button', { name: 'Clear search' }).click();
	await expect(search).toHaveValue('');
	await expect(history.getByRole('link')).toHaveCount(albums.length);
	await expect(first.getByRole('link', { name: /First Album/ })).toBeVisible();
});

test('keyboard swaps save the full lineup and survive a reload', async ({ page }) => {
	const { first, podium } = await openAlbums(page);
	const second = podium.getByRole('listitem', { name: 'Spot 2' });

	await first.getByRole('link', { name: /First Album/ }).press('2');
	await expect(first.getByRole('link', { name: /Second Album/ })).toBeVisible();
	await expect(second.getByRole('link', { name: /First Album/ })).toBeVisible();
	await page.reload();
	await expect(first.getByRole('link', { name: /Second Album/ })).toBeVisible();
	await expect(second.getByRole('link', { name: /First Album/ })).toBeVisible();

	await second.getByRole('link', { name: /First Album/ }).press('Delete');
	await expect(second.getByRole('link')).toHaveCount(0);
	await expect(page.getByRole('region', { name: 'Listening history' }).getByRole('link')).toHaveCount(albums.length);
});

test('retry applies a podium change to the latest lineup after a conflict', async ({ page }) => {
	const { row, first, podium } = await openAlbums(page);
	const latest: AlbumPodium = { revision: 4, custom: true, slots: [albums[0].id, albums[3].id, albums[2].id] };
	let request: AlbumPodium | undefined;
	await page.route('**/api/account/album-podium', async (route) => {
		if (route.request().method() === 'GET') return route.fulfill({ json: latest });
		const change = route.request().postDataJSON() as AlbumPodium;
		if (change.revision !== latest.revision) return route.fulfill({ status: 409, json: {} });
		request = change;
		await route.fulfill({ json: { ...change, revision: change.revision + 1 } });
	});

	await row.press('1');
	const toast = page.getByRole('alert').filter({ hasText: 'Your podium changed on another device' });
	await expect(toast).toBeVisible();
	await expect(podium.getByRole('listitem', { name: 'Spot 2' })).toContainText('Fourth Album');
	await toast.getByRole('button', { name: 'Retry' }).click();
	await expect(first.getByRole('link', { name: /Fourth Album/ })).toBeVisible();
	expect(request).toEqual({ ...latest, slots: [albums[3].id, albums[0].id, albums[2].id] });
	await expect(toast).toHaveCount(0);
});

test('retrying a failed initial podium load restores the saved lineup', async ({ page }) => {
	await mockLibrary(page, albums);
	const saved: AlbumPodium = {
		revision: 1,
		custom: true,
		slots: [albums[3].id, '', albums[1].id],
	};
	let firstRead = true;
	await page.route('**/api/account/album-podium', (route) => {
		if (route.request().method() !== 'GET') return route.fallback();
		if (!firstRead) return route.fulfill({ json: saved });
		firstRead = false;
		return route.fulfill({ status: 503, json: {} });
	});
	await page.goto('/albums');

	const status = page.getByRole('status').filter({ hasText: 'Could not load your podium.' });
	const podium = page.getByRole('region', { name: 'Albums podium' });
	const first = podium.getByRole('listitem', { name: 'Spot 1' });
	await expect(status).toBeVisible();
	await expect(first.getByRole('link', { name: /First Album/ })).not.toHaveAttribute('aria-keyshortcuts');

	await page.getByRole('button', { name: 'Retry', exact: true }).click();
	await expect(first.getByRole('link', { name: /Fourth Album/ })).toHaveAttribute(
		'aria-keyshortcuts',
		'1 2 3 Delete',
	);
	await expect(podium.getByRole('listitem', { name: 'Spot 2' }).getByRole('link')).toHaveCount(0);
	await expect(status).toHaveCount(0);
});

test('automatic podium breaks rating ties by listening date and leaves unrated albums in history', async ({ page }) => {
	const { podium } = await openAlbums(page, [
		albums[0],
		{ ...albums[1], rating: 5, listened_at: '2026-01-02T00:00:00Z' },
		{ ...albums[2], rating: null, listened_at: null },
		albums[3],
	]);

	await expect(podium.getByRole('listitem', { name: 'Spot 1' })).toContainText('Second Album');
	await expect(podium.getByRole('listitem', { name: 'Spot 2' })).toContainText('First Album');
	await expect(podium.getByRole('listitem', { name: 'Spot 3' })).toContainText('Fourth Album');

	const history = page.getByRole('region', { name: 'Listening history' });
	const unrated = history.getByRole('link', { name: /Third Album/ });
	await expect(unrated).toContainText('Unrated');
	await expect(unrated).toContainText('No date');

	for (const column of ['Rating', 'Listened on']) {
		const sort = history.getByRole('button', { name: new RegExp(`^Sort by ${column}`) });
		await sort.click();
		await expect(history.getByRole('link').last()).toContainText('Third Album');
		await sort.click();
		await expect(history.getByRole('link').last()).toContainText('Third Album');
	}
});

test('a filtered result can replace a podium album and clearing search restores the other rows', async ({ page }) => {
	const { first } = await openAlbums(page);
	const search = page.getByRole('searchbox', { name: 'Search albums' });
	const history = page.getByRole('region', { name: 'Listening history' });
	const rows = history.getByRole('link');

	await search.fill('Forth Albm');
	await expect(rows).toHaveCount(1);
	expect((await bounds(history)).y).toBeLessThan((await bounds(first)).y);
	await expect(first.getByRole('link', { name: /First Album/ })).toBeVisible();
	await rows.first().press('1');
	await expect(first.getByRole('link', { name: /Fourth Album/ })).toBeVisible();

	await search.clear();
	await expect(rows).toHaveCount(albums.length);
	await expect(history.getByRole('link', { name: /First Album/ })).toBeVisible();
	await expect(first.getByRole('link', { name: /Fourth Album/ })).toBeVisible();
});
