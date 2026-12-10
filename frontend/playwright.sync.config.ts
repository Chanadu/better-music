import { defineConfig } from '@playwright/test';
import config, { previewServer } from './playwright.config';

const { TEST_POSTGRES_URL, TEST_SUPERTOKENS_URI, TEST_SUPERTOKENS_API_KEY } = process.env;
if (!TEST_POSTGRES_URL || !TEST_SUPERTOKENS_URI || !TEST_SUPERTOKENS_API_KEY) {
	throw new Error(
		'Set TEST_POSTGRES_URL, TEST_SUPERTOKENS_URI and TEST_SUPERTOKENS_API_KEY for disposable services.',
	);
}

export default defineConfig(config, {
	testDir: './integration-tests',
	use: { serviceWorkers: 'allow' },
	webServer: [
		previewServer,
		{
			command: 'go run .',
			cwd: '../backend',
			port: 8080,
			timeout: 120_000,
			env: {
				POSTGRES_URL: TEST_POSTGRES_URL,
				SUPERTOKENS_CONNECTION_URI: TEST_SUPERTOKENS_URI,
				SUPERTOKENS_API_KEY: TEST_SUPERTOKENS_API_KEY,
				AUTH_API_DOMAIN: previewServer.url,
				AUTH_WEBSITE_DOMAIN: previewServer.url,
				SERVER_HOST: '127.0.0.1',
				SERVER_PORT: '8080',
				LOG_ENABLE: 'false',
				LOG_DEBUG: 'false',
			},
		},
	],
});
