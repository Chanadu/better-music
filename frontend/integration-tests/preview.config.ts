import { defineConfig } from 'vite';

// Serve the adapter output, including the fallback HTML precached by the service worker.
export default defineConfig({
	build: { outDir: 'build' },
	preview: {
		proxy: { '/api': process.env.BETTER_MUSIC_API_PROXY! },
	},
});
