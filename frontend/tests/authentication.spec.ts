import { expect, test, type Page, type Route } from '@playwright/test';

const accountId = '00000000-0000-4000-8000-000000000001';
const email = 'listener@example.com';
const password = 'Listening123';

function mockAuth(page: Page, path: string, handler: (route: Route) => Promise<void>) {
	return page.route(new RegExp('/api/auth/(?:public/)?' + path + '$'), handler);
}

function sessionResponse() {
	return {
		json: { status: 'OK' },
		headers: {
			'front-token': Buffer.from(
				JSON.stringify({ uid: accountId, ate: Date.now() + 3_600_000, up: {} }),
			).toString('base64'),
		},
	};
}

function credentialsResponse() {
	const timeJoined = Date.UTC(2026, 0, 1);
	return {
		...sessionResponse(),
		json: {
			status: 'OK',
			user: {
				id: accountId,
				emails: [email],
				phoneNumbers: [],
				thirdParty: [],
				tenantIds: ['public'],
				isPrimaryUser: false,
				timeJoined,
				loginMethods: [
					{ recipeId: 'emailpassword', recipeUserId: accountId, email, tenantIds: ['public'], timeJoined },
				],
			},
		},
	};
}

async function mockSignedInLibrary(page: Page) {
	await page.route('**/api/account', (route) => {
		if (route.request().method() !== 'GET') return route.fallback();
		return route.fulfill({ json: { email } });
	});
	await page.route('**/api/session', (route) => route.fulfill({ json: { user_id: accountId } }));
	await page.route('**/api/sync/*/pull', (route) =>
		route.fulfill({ json: { checkpoint: { epoch: accountId, sequence: '0' }, documents: [] } }),
	);
}

test.beforeEach(async ({ page }) => {
	await mockAuth(page, 'session/refresh', (route) => route.fulfill({ status: 401, json: {} }));
});

test('sign-in keeps a visible status while checking for an existing session', async ({ page }) => {
	let finishCheck!: () => void;
	const pending = new Promise<void>((resolve) => (finishCheck = resolve));
	await mockAuth(page, 'session/refresh', async (route) => {
		await pending;
		await route.fulfill({ status: 401, json: {} });
	});

	await page.goto('/login');
	try {
		await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
		await expect(page.getByRole('status')).toContainText('Checking your session');
	} finally {
		finishCheck();
	}
	await expect(page.getByLabel('Email address')).toBeVisible();
});

test('sign-in reports a rejected attempt and lets the listener retry', async ({ page }) => {
	let attempts = 0;
	let rejectFirstAttempt!: () => void;
	const firstAttempt = new Promise<void>((resolve) => (rejectFirstAttempt = resolve));
	await mockSignedInLibrary(page);
	await mockAuth(page, 'signin', async (route) => {
		attempts += 1;
		if (attempts === 1) {
			await firstAttempt;
			await route.fulfill({ json: { status: 'WRONG_CREDENTIALS_ERROR' } });
		} else {
			expect(route.request().postDataJSON().formFields).toEqual([
				{ id: 'email', value: email },
				{ id: 'password', value: password },
			]);
			await route.fulfill(credentialsResponse());
		}
	});

	await page.goto('/login');
	const address = page.getByLabel('Email address');
	await address.fill('LISTENER@EXAMPLE.COM');
	const secret = page.getByLabel('Password', { exact: true });
	await secret.fill('incorrect');
	const submit = page.getByRole('button', { name: 'Sign in' });
	await submit.click();
	try {
		await expect(page.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
		await secret.press('Enter');
	} finally {
		rejectFirstAttempt();
	}
	await expect(page.getByRole('alert')).toContainText('Email or password is incorrect');
	await expect(address).toHaveValue('LISTENER@EXAMPLE.COM');
	await expect(submit).toBeEnabled();

	await secret.fill(password);
	await secret.press('Enter');
	await expect(page).toHaveURL('/');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('betterMusicUserId'))).toBe(accountId);
	expect(attempts).toBe(2);
});

test('reauthentication keeps the saved library link and supports provisioned email addresses', async ({ page }) => {
	await mockSignedInLibrary(page);
	await page.addInitScript((id) => localStorage.setItem('betterMusicUserId', id), accountId);
	await mockAuth(page, 'signin', (route) => route.fulfill({ json: { status: 'WRONG_CREDENTIALS_ERROR' } }));

	await page.goto('/login');
	const savedLibrary = page.getByRole('link', { name: 'Return to your saved library' });
	await expect(savedLibrary).toHaveAttribute('href', '/');
	await page.getByLabel('Email address').fill('josé@example.com');
	await page.getByLabel('Password', { exact: true }).fill(password);

	const request = page.waitForRequest((request) => /\/signin$/.test(request.url()), { timeout: 5000 });
	await page.getByRole('button', { name: 'Sign in' }).click();
	const submission = await request;
	expect(submission.headers()['x-better-music-account']).toBe(accountId);
	expect(submission.postDataJSON().formFields).toContainEqual({ id: 'email', value: 'josé@example.com' });
	await expect(page.getByRole('alert')).toContainText('Email or password is incorrect');

	await page.route(page.url().replace('/login', '/'), (route) =>
		route.fulfill({ body: 'Library startup requested' }),
	);
	const navigation = page.waitForRequest(
		(request) => request.isNavigationRequest() && new URL(request.url()).pathname === '/',
	);
	await savedLibrary.click();
	await navigation;
});

test('an existing verified session skips the sign-in form', async ({ page }) => {
	await mockSignedInLibrary(page);
	await mockAuth(page, 'session/refresh', (route) => route.fulfill(sessionResponse()));

	await page.goto('/login');
	await expect(page).toHaveURL('/');
	await expect.poll(() => page.evaluate(() => localStorage.getItem('betterMusicUserId'))).toBe(accountId);
});

test('mobile signup explains invalid passwords and submits matching fields', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await mockSignedInLibrary(page);
	await mockAuth(page, 'signup', (route) => route.fulfill(credentialsResponse()));

	await page.goto('/login');
	await page.getByRole('link', { name: 'Create an account' }).click();
	await expect(page).toHaveURL('/create-account');
	await page.getByLabel('Email address').fill(email);
	const secret = page.getByLabel('Password', { exact: true });
	const confirmation = page.getByLabel('Confirm password', { exact: true });
	const submit = page.getByRole('button', { name: 'Create account' });
	await secret.fill('onlyletters');
	await confirmation.fill('onlyletters');
	await submit.click();
	await expect(secret).toHaveAccessibleDescription(/letter and a number/);
	await expect(secret).toHaveAttribute('aria-invalid', 'true');

	await secret.fill(password);
	await confirmation.fill('Different123');
	await submit.click();
	await expect(confirmation).toHaveAccessibleDescription('Passwords must match.');

	await confirmation.focus();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Show confirm password' })).toBeFocused();
	await page.keyboard.press('Space');
	await expect(confirmation).toHaveAttribute('type', 'text');
	await expect(secret).toHaveAttribute('type', 'password');
	await confirmation.fill(password);
	await expect(page.getByRole('button', { name: 'Hide confirm password' })).toBeInViewport({ ratio: 1 });

	const request = page.waitForRequest((request) => /\/signup$/.test(request.url()));
	await submit.click();
	expect((await request).postDataJSON().formFields).toEqual([
		{ id: 'email', value: email },
		{ id: 'password', value: password },
	]);
	await expect(page).toHaveURL('/');
});

test('forgot-password directs the listener to the administrator and back to sign-in', async ({ page }) => {
	await page.goto('/login');
	await page.getByRole('link', { name: 'Forgot password?' }).click();
	await expect(page).toHaveURL('/forgot-password');
	await expect(page.getByText(/administrator.*single-use reset link/)).toBeVisible();
	await page.getByRole('link', { name: 'Back to sign in' }).click();
	await expect(page.getByLabel('Email address')).toBeVisible();
});

test('a reset URL without a token points back to recovery', async ({ page }) => {
	await page.goto('/auth/reset-password');
	await expect(page.getByRole('alert')).toContainText(/reset link/);
	await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
	await page.getByRole('link', { name: 'Request a reset link from your administrator' }).click();
	await expect(page).toHaveURL('/forgot-password');
});

test('a pending reset does not take the listener back after they leave the form', async ({ page }) => {
	let completeReset!: () => void;
	const pending = new Promise<void>((resolve) => (completeReset = resolve));
	await mockAuth(page, 'user/password/reset', async (route) => {
		await pending;
		await route.fulfill({ json: { status: 'OK' } });
	});

	await page.goto('/auth/reset-password?token=sample-reset-token');
	await page.getByLabel('New password', { exact: true }).fill(password);
	await page.getByLabel('Confirm password', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Save password' }).click();

	const response = page.waitForResponse((response) => /\/user\/password\/reset$/.test(response.url()));
	try {
		await page.getByRole('link', { name: 'Back to sign in' }).click();
		await expect(page.getByLabel('Email address')).toBeVisible();
	} finally {
		completeReset();
	}
	await response;
	const returnedToReset = await page.waitForURL('**/auth/reset-password', { timeout: 500 }).then(
		() => true,
		() => false,
	);
	expect(returnedToReset).toBe(false);
	await expect(page).toHaveURL('/login');
});

for (const status of ['OK', 'RESET_PASSWORD_INVALID_TOKEN_ERROR']) {
	test(`reset handles ${status === 'OK' ? 'a successful change' : 'an expired link'}`, async ({ page }) => {
		await mockAuth(page, 'user/password/reset', (route) => route.fulfill({ json: { status } }));
		await page.goto('/auth/reset-password?token=sample-reset-token');
		await page.getByLabel('New password', { exact: true }).fill(password);
		await page.getByLabel('Confirm password', { exact: true }).fill(password);

		const request = page.waitForRequest((request) => /\/user\/password\/reset$/.test(request.url()));
		await page.getByRole('button', { name: 'Save password' }).click();
		expect((await request).postDataJSON()).toMatchObject({
			token: 'sample-reset-token',
			formFields: [{ id: 'password', value: password }],
		});

		if (status === 'OK') {
			await expect(page.getByRole('status')).toContainText('Password updated');
			await expect(page).toHaveURL('/auth/reset-password');
			await page.getByRole('link', { name: 'Back to sign in' }).click();
			await expect(page.getByLabel('Email address')).toBeVisible();
		} else {
			await expect(page.getByRole('alert')).toContainText('expired or was already used');
			await expect(page.getByRole('button', { name: 'Save password' })).toBeEnabled();
		}
	});
}
