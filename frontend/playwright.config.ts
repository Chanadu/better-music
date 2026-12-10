import { defineConfig, devices } from '@playwright/test';

export const previewURL = 'http://127.0.0.1:4173';
export const previewCommand = 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort';

const previewServer = {
	// Test a fixed build so a development-server reload cannot reset a browser interaction.
	command: `npm run build && ${previewCommand}`,
	url: previewURL,
};

export default defineConfig({
	testDir: './tests',
	use: {
		baseURL: previewURL,
		serviceWorkers: 'block',
		trace: 'retain-on-failure',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 1000 } } }],
	webServer: previewServer,
});
