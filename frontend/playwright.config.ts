import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export const previewServer = {
	// Test a fixed build so a development-server reload cannot reset a browser interaction.
	command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
	url: baseURL,
};

export default defineConfig({
	testDir: './tests',
	use: {
		baseURL,
		serviceWorkers: 'block',
		trace: 'retain-on-failure',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 1000 } } }],
	webServer: previewServer,
});
