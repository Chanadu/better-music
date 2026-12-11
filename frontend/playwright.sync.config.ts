import { defineConfig } from '@playwright/test';
import config, { previewCommand, previewURL } from './playwright.config';

const apiPort = 18080;
const { TEST_POSTGRES_URL, TEST_SUPERTOKENS_URI, TEST_SUPERTOKENS_API_KEY } = process.env;
if (!TEST_POSTGRES_URL || !TEST_SUPERTOKENS_URI || !TEST_SUPERTOKENS_API_KEY) {
	throw new Error(
		'Set TEST_POSTGRES_URL, TEST_SUPERTOKENS_URI and TEST_SUPERTOKENS_API_KEY for disposable services.',
	);
}

export default defineConfig({
	...config,
	testDir: './integration-tests',
	// The disposable in-memory SuperTokens Core uses SQLite and can reject concurrent signups.
	workers: 1,
	use: { ...config.use, serviceWorkers: 'allow' },
	webServer: [
		{
			command: 'go run .',
			cwd: '../backend',
			port: apiPort,
			timeout: 120_000,
			env: {
				POSTGRES_URL: TEST_POSTGRES_URL,
				SUPERTOKENS_CONNECTION_URI: TEST_SUPERTOKENS_URI,
				SUPERTOKENS_API_KEY: TEST_SUPERTOKENS_API_KEY,
				AUTH_API_DOMAIN: previewURL,
				AUTH_WEBSITE_DOMAIN: previewURL,
				SERVER_HOST: '127.0.0.1',
				SERVER_PORT: String(apiPort),
				LOG_ENABLE: 'false',
				LOG_DEBUG: 'false',
			},
		},
		{
			command: `${previewCommand} --config integration-tests/preview.config.ts`,
			url: previewURL,
			env: { BETTER_MUSIC_API_PROXY: `http://127.0.0.1:${apiPort}` },
		},
	],
});
