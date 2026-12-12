import { expect, test } from '@playwright/test';
import { albums, bounds, mockLibrary, openAlbums } from './support/library';

const queueAlbums = albums.slice(0, 2).map((album, index) => ({
	...album,
	listened: false,
	listened_at: null,
	rating: null,
	created_at: `2026-01-0${index + 1}T12:00:00Z`,
}));

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
	test(`Listen updates the first and last queue row with ${reducedMotion} motion`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion });
		await mockLibrary(page, []);
		await page.route('**/api/sync/albums/push', (route) => route.fulfill({ json: [] }));
		await page.addInitScript(() => {
			const animate = Element.prototype.animate;
			Element.prototype.animate = function (keyframes, options) {
				const animation = animate.call(this, keyframes, options);
				if (
					this.matches('ul[aria-label="Listening queue"] > li') &&
					Number(animation.effect?.getTiming().duration) > 0
				) {
					const count = Number(document.documentElement.dataset.queueAnimations ?? 0);
					document.documentElement.dataset.queueAnimations = String(count + 1);
					document.documentElement.dataset.queueAnimationLeft = String(this.getBoundingClientRect().left);
				}
				return animation;
			};
		});
		await page.goto('/listen');
		await expect(page.getByRole('heading', { name: 'Nothing in your queue' })).toBeVisible();

		await page.getByRole('button', { name: 'Add album' }).click();
		const add = page.getByRole('dialog', { name: 'Add album' });
		await add.getByRole('combobox', { name: 'Artist' }).selectOption({ label: 'Test Artist' });
		await add.getByRole('textbox', { name: 'Album title' }).fill('New Queue Album');
		await add.getByRole('button', { name: 'Add album' }).click();
		const queue = page.getByRole('list', { name: 'Listening queue' });
		await expect(queue.getByRole('link', { name: 'View New Queue Album' })).toBeVisible();
		await expect(page.getByRole('status').filter({ hasText: 'Added to queue' })).toContainText('New Queue Album');
		const animations = () => page.locator('html').getAttribute('data-queue-animations');
		if (reducedMotion === 'no-preference') await expect.poll(animations).toBe('1');
		const queueLeft = (await bounds(queue)).x;

		await page.getByRole('region', { name: 'Next up' }).getByRole('button', { name: 'Mark as listened' }).click();
		const listen = page.getByRole('dialog', { name: 'Mark as listened' });
		await expect(listen.getByRole('radio', { checked: true })).toHaveCount(0);
		await listen.getByRole('button', { name: 'Save unrated' }).click();
		await expect(page.getByRole('status').filter({ hasText: 'Album marked as listened' })).toBeVisible();
		await expect(page.locator('ul[aria-label="Listening queue"] > li')).toHaveCount(0);
		await expect(page.getByRole('heading', { name: 'Nothing in your queue' })).toBeVisible();
		expect(await animations()).toBe(reducedMotion === 'reduce' ? null : '2');
		if (reducedMotion === 'no-preference') {
			const exitLeft = await page.locator('html').getAttribute('data-queue-animation-left');
			expect(Number(exitLeft)).toBeCloseTo(queueLeft);
		}
	});
}

test('an empty Home can create an artist while preserving the first album draft', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await mockLibrary(page, [], []);
	await page.route('**/api/sync/*/push', (route) => route.fulfill({ json: [] }));
	await page.goto('/');

	const nextUp = page.getByRole('region', { name: 'Home', exact: true }).getByRole('region', { name: 'Next up' });
	await expect(nextUp.getByText('Add an album to start your queue.')).toBeVisible();
	await expect(nextUp.getByRole('button', { name: 'Add album' })).toHaveCount(0);
	const add = page.getByRole('button', { name: 'Create album', exact: true });
	const dock = page.getByRole('navigation', { name: 'Library', exact: true });
	const fab = await bounds(add);
	expect(fab.y + fab.height).toBeLessThan((await bounds(dock)).y);
	await add.click();
	const addAlbum = page.getByRole('dialog', { name: 'Add album' });
	await expect(addAlbum.getByRole('switch', { name: 'Listened' })).not.toBeChecked();
	await addAlbum.getByRole('textbox', { name: 'Album title' }).fill('First record');
	await addAlbum.getByRole('button', { name: 'Create artist' }).click();

	const addArtist = page.getByRole('dialog', { name: 'Create artist' });
	await addArtist.getByRole('textbox', { name: 'Artist name' }).fill('First artist');
	await addArtist.getByRole('button', { name: 'Create artist' }).click();
	await expect(addAlbum.getByRole('textbox', { name: 'Album title' })).toHaveValue('First record');
	await expect(addAlbum.getByRole('combobox', { name: 'Artist' }).locator('option:checked')).toHaveText(
		'First artist',
	);
	await addAlbum.getByRole('button', { name: 'Add album' }).click();
	await expect(nextUp.getByRole('link', { name: 'View First record' })).toBeVisible();
});

test('populated Home offers album capture and protects a draft from dismissal', async ({ page }) => {
	await mockLibrary(page, queueAlbums.slice(0, 1));
	await page.goto('/');
	const nextUp = page.getByRole('region', { name: 'Next up' });
	const add = page.getByRole('button', { name: 'Create album', exact: true });
	await expect(nextUp.getByRole('link', { name: 'View First Album' })).toBeVisible();
	await expect(nextUp.getByRole('button', { name: 'Add album' })).toHaveCount(0);
	await add.click();

	const form = page.getByRole('dialog', { name: 'Add album' });
	const title = form.getByRole('textbox', { name: 'Album title' });
	const listened = form.getByRole('switch', { name: 'Listened' });
	const discard = page.getByRole('dialog', { name: 'Discard changes?' });
	await expect(listened).not.toBeChecked();
	await listened.press('Space');
	await expect(listened).toBeChecked();
	await title.fill('Draft album');
	await page.keyboard.press('Escape');
	await expect(discard.getByRole('button', { name: 'Keep editing' })).toBeFocused();
	await discard.getByRole('button', { name: 'Keep editing' }).click();
	await expect(title).toHaveValue('Draft album');

	await page.mouse.click(4, 4);
	await expect(discard).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(title).toHaveValue('Draft album');

	await form.getByRole('button', { name: 'Close' }).click();
	await discard.getByRole('button', { name: 'Discard changes' }).click();
	await expect(form).toBeHidden();
	await page.setViewportSize({ width: 390, height: 844 });
	await add.click();
	await expect(title).toHaveValue('');
	await expect(listened).not.toBeChecked();
});

test('library search ranks matches offline and restores the selected sort', async ({ page, context }) => {
	await openAlbums(page, [
		...albums,
		{
			...albums[0],
			id: '00000000-0000-4000-8000-000000000050',
			title: 'Queued Record',
			listened: false,
			rating: null,
			listened_at: null,
		},
	]);

	const history = page.getByRole('region', { name: 'Listening history' });
	const rows = history.getByRole('link');
	await history.getByRole('button', { name: /^Sort by Rating/ }).click();
	await expect(rows.first()).toContainText('First Album');

	await page.goto('/artists');
	const artistSearch = page.getByRole('searchbox', { name: 'Search artists' });
	await expect(page.getByText('Test Artist', { exact: true })).toBeVisible();
	await artistSearch.fill('Test Artsit');
	await expect(page.getByText('Sorted by Relevance')).toBeVisible();
	await expect(page.getByRole('button', { name: /^Sort by Rating/ })).toHaveCount(0);
	await expect(page.getByText('Test Artist', { exact: true })).toBeVisible();

	await page.goto('/listen');
	const queueSearch = page.getByRole('searchbox', { name: 'Search queue' });
	const queueResult = page.getByRole('region', { name: 'Queue' }).getByRole('link', { name: 'View Queued Record' });
	await expect(queueResult).toBeVisible();
	await queueSearch.fill('Queud Recrd');
	await expect(page.getByText('Sorted by Relevance')).toBeVisible();
	await expect(queueResult).toBeVisible();

	await page.goto('/albums');
	await expect(rows).toHaveCount(4);
	await context.setOffline(true);
	const search = page.getByRole('searchbox', { name: 'Search albums' }).filter({ visible: true });
	await search.fill('Test Artsit');
	await expect(rows).toHaveCount(4);
	await search.fill('Fourth Album');
	await expect(page.getByText('Sorted by Relevance')).toBeVisible();
	await expect(rows).toHaveCount(2);
	await expect(rows.first()).toContainText('Fourth Album');
	await expect(rows.last()).toContainText('First Album');
	await search.fill('Forth Albm');
	await expect(rows.filter({ hasText: 'Fourth Album' })).toBeVisible();
	await search.fill('zzzzzzzz');
	await expect(page.getByText('No albums found')).toBeVisible();
	await search.fill('   ');
	await expect(page.getByText('Sorted by Relevance')).toHaveCount(0);
	await expect(rows).toHaveCount(4);
	await expect(rows.first()).toContainText('First Album');
});

test('desktop Listen places Next up left of the sortable queue and opens album details from a row', async ({
	page,
}) => {
	await mockLibrary(page, queueAlbums);
	await page.route('**/api/sync/albums/push', (route) => route.fulfill({ json: [] }));
	await page.goto('/listen');

	const queue = page.getByRole('list', { name: 'Listening queue' });
	const rows = queue.getByRole('listitem');
	await expect(rows).toHaveCount(2);
	const nextUp = await bounds(page.getByRole('region', { name: 'Next up' }));
	const queueColumn = await bounds(page.getByRole('region', { name: 'Queue' }));
	expect(nextUp.x + nextUp.width).toBeLessThan(queueColumn.x);
	expect(nextUp.y).toBeCloseTo(queueColumn.y);
	await expect(rows.first()).toContainText('Second Album');
	await page.getByRole('button', { name: /^Sort by Added on/ }).click();
	await expect(rows.first()).toContainText('First Album');
	await page.reload();
	await expect(rows.first()).toContainText('First Album');

	await expect(
		page.getByRole('region', { name: 'Next up' }).getByRole('button', { name: 'Mark as listened' }),
	).toBeEnabled();
	await expect(queue.getByRole('button')).toHaveCount(0);
	await rows.first().getByRole('link', { name: 'View First Album' }).click();
	await page.getByRole('button', { name: 'Mark as listened' }).click();
	const dialog = page.getByRole('dialog', { name: 'Mark as listened' });
	await expect(dialog.getByRole('heading', { name: 'Mark as listened' })).toBeVisible();
	const fourthStar = dialog.getByRole('radio', { name: '4 stars' });
	await fourthStar.press('Space');
	await expect(fourthStar).toBeChecked();
	await fourthStar.locator('..').click();
	await expect(fourthStar).not.toBeChecked();
	await expect(dialog.getByRole('button', { name: 'Save unrated' })).toBeEnabled();
	await fourthStar.press('Space');
	await expect(fourthStar).toBeChecked();
	await fourthStar.press('Space');
	await expect(fourthStar).not.toBeChecked();
	await fourthStar.press('Space');
	await expect(fourthStar).toBeChecked();
	await dialog.getByRole('button', { name: 'Add note' }).click();
	const notes = page.getByRole('dialog', { name: 'Notes' });
	await notes.getByRole('textbox', { name: 'Listening notes' }).fill('Saved from the listen sheet');
	await notes.getByRole('button', { name: 'Done' }).click();
	await dialog.getByRole('button', { name: 'Save listen' }).click();
	await expect(dialog).not.toBeVisible();
	const toast = page.getByRole('status').filter({ hasText: 'Album marked as listened' });
	await expect(toast).toContainText('First Album · Test Artist');
	await expect(page.getByText('Saved from the listen sheet')).toBeVisible();
	await expect(toast.locator('[data-toast-countdown]')).toHaveCSS('animation-duration', '4.5s');
	await page.getByRole('link', { name: 'Go back' }).click();
	await expect(rows).toHaveCount(1);
	await expect(rows.first()).toContainText('Second Album');
});

test('the mobile info toast counts down along its bottom edge and dismisses', async ({ page, context }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await mockLibrary(page, queueAlbums);
	await page.goto('/listen');
	await expect(page.getByRole('list', { name: 'Listening queue' }).getByRole('listitem')).toHaveCount(2);
	await context.setOffline(true);

	const toast = page.getByRole('status').filter({ hasText: 'You’re offline' });
	await expect(toast).toContainText('Showing your saved library');
	const toastBounds = await bounds(toast);
	const dock = await bounds(page.getByRole('navigation', { name: 'Library', exact: true }));
	expect(toastBounds.y + toastBounds.height).toBeLessThan(dock.y);

	const timer = toast.locator('[data-toast-countdown]');
	await expect(timer).toHaveCSS('animation-name', 'library-toast-countdown');
	await expect(timer).toHaveCSS('transform-origin', '0px 1px');
	const timerBounds = await bounds(timer);
	expect(timerBounds.y + timerBounds.height).toBeCloseTo(toastBounds.y + toastBounds.height);
	await expect
		.poll(async () => timer.evaluate((element) => parseFloat(getComputedStyle(element).scale)))
		.toBeLessThan(0.95);
	await expect(toast).toHaveCount(0, { timeout: 7500 });
});

test('desktop Listen keeps Next up visible while the page scrolls the queue', async ({ page }) => {
	const longQueue = Array.from({ length: 30 }, (_, index) => ({
		...queueAlbums[0],
		id: `00000000-0000-4000-8000-000000001${String(index).padStart(3, '0')}`,
		title: `Queued album ${index + 1}`,
	}));
	await mockLibrary(page, longQueue);
	await page.goto('/listen');

	const nextUp = page.getByRole('region', { name: 'Next up' });
	const rows = page.getByRole('list', { name: 'Listening queue' }).getByRole('listitem');
	await expect(rows).toHaveCount(longQueue.length);
	const start = await bounds(nextUp);
	const artwork = nextUp.getByRole('link', { name: /^View Queued album/ }).locator('[role="img"]');
	expect((await bounds(artwork)).width).toBeCloseTo(start.width);
	expect((await bounds(nextUp.getByRole('button', { name: 'Mark as listened' }))).width).toBeCloseTo(start.width);
	const firstRow = await bounds(rows.first());
	await page.mouse.move(start.x + start.width / 2, start.y + 8);
	await page.mouse.wheel(0, 400);

	await expect.poll(async () => (await bounds(nextUp)).y).toBeCloseTo(24);
	await expect.poll(async () => (await bounds(rows.first())).y).toBeLessThan(firstRow.y - 300);
});

test('mobile Listen stacks the panes, shares the next pick with Home, and reuses expandable controls', async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 740 });
	await mockLibrary(page, queueAlbums);
	await page.goto('/listen');

	const queue = page.getByRole('list', { name: 'Listening queue' });
	const rows = queue.getByRole('listitem');
	await expect(rows).toHaveCount(2);
	const listen = page.getByRole('region', { name: 'Listen', exact: true });
	const nextUp = listen.getByRole('region', { name: 'Next up' });
	const nextBox = await bounds(nextUp);
	expect(nextBox.y + nextBox.height).toBeLessThan((await bounds(queue)).y);
	const nextAlbum = nextUp.getByRole('link', { name: /^View / });
	await expect(nextAlbum).toBeVisible();
	const initialPick = await nextAlbum.getAttribute('aria-label');
	await nextUp.getByRole('button', { name: 'Shuffle' }).click();
	await expect(nextAlbum).not.toHaveAttribute('aria-label', initialPick!);
	const newPick = await nextAlbum.getAttribute('aria-label');
	const dock = page.getByRole('navigation', { name: 'Library' });
	await dock.getByRole('link', { name: 'Home' }).click();
	const home = page.getByRole('region', { name: 'Home', exact: true });
	await expect(home.getByRole('region', { name: 'Next up' }).getByRole('link', { name: newPick! })).toBeVisible();
	await dock.getByRole('link', { name: 'Listen' }).click();

	const title = await bounds(rows.first().getByText('Second Album', { exact: true }));
	const date = await bounds(rows.first().locator('time'));
	expect(title.x + title.width).toBeLessThan(date.x);
	expect(date.x + date.width).toBeLessThan(320);

	const queueSection = listen.getByRole('region', { name: 'Queue' });
	const queueHeading = queueSection.getByRole('heading', { name: 'Queue' });
	const queueSort = queueSection.getByRole('button', { name: 'Sort queue' });
	const headingBox = await bounds(queueHeading);
	const sortBox = await bounds(queueSort);
	expect(Math.abs(sortBox.y + sortBox.height / 2 - headingBox.y - headingBox.height / 2)).toBeLessThan(2);
	await queueSort.click();
	const sortRow = queueSection.getByRole('group', { name: 'Queue sorting' });
	await expect(sortRow.getByRole('button', { pressed: true })).toContainText('Added');
	await sortRow.getByRole('button', { name: /^Sort by Album/ }).click();
	await expect(rows.first()).toContainText('First Album');
	await page.keyboard.press('Escape');
	await expect(sortRow).toHaveCount(0);

	await page.getByRole('button', { name: 'Show queue search' }).click();
	const search = page.getByRole('searchbox', { name: 'Search queue' });
	await expect(search).toBeFocused();
	await search.fill('zzzzzzzz');
	await expect(page.getByRole('heading', { name: 'No queued albums found' })).toBeVisible();
	await page.getByRole('button', { name: 'Clear search' }).click();
	await expect(rows.first()).toContainText('First Album');

	await rows.first().locator('time').click();
	await expect(page).toHaveURL(/\/album\?/);
});
