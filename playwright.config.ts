import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './e2e/visual',
	outputDir: 'test-results',
	snapshotPathTemplate: '{testDir}/__snapshots__/{testName}-{projectName}{ext}',
	fullyParallel: false,
	forbidOnly: true,
	retries: 0,
	reporter: [['list']],
	use: {
		baseURL: 'http://127.0.0.1:5173',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure'
	},
	projects: [
		{
			name: 'desktop',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } }
		},
		{
			name: 'mobile',
			use: {
				...devices['iPhone 13'],
				browserName: 'chromium',
				viewport: { width: 390, height: 844 }
			}
		}
	],
	webServer: {
		command: 'bun run dev -- --host 127.0.0.1',
		url: 'http://127.0.0.1:5173',
		reuseExistingServer: true,
		timeout: 120_000
	}
});
