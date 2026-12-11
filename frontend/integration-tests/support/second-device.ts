import { test as base, type Page } from '@playwright/test';

export const test = base.extend<{ secondDevice: Page }>({
	secondDevice: async ({ browser, baseURL, viewport }, use) => {
		const context = await browser.newContext({ baseURL, viewport });
		try {
			await use(await context.newPage());
		} finally {
			await context.close();
		}
	},
});
