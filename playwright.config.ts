import { defineConfig, devices } from '@playwright/test';

const port = 4174;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: '75%',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'dot',
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: 'node scripts/serve.mjs',
    env: { PORT: String(port) },
    url: `http://127.0.0.1:${port}/gallery/index.html`,
    reuseExistingServer: false,
  },
  // Fixed shares keep each worker on one engine. Without them every worker starts every browser.
  projects: [
    { name: 'chromium', workers: 4, testDir: 'tests/browser', use: devices['Desktop Chrome'] },
    { name: 'firefox', workers: 6, testDir: 'tests/browser', use: devices['Desktop Firefox'] },
    { name: 'webkit', workers: 6, testDir: 'tests/browser', use: devices['Desktop Safari'] },
    { name: 'visual', workers: 2, testDir: 'tests/visual', use: devices['Desktop Chrome'] },
  ],
  // The default threshold of .2 misses a changed colour, such as another red for errors.
  expect: { toHaveScreenshot: { maxDiffPixels: 20, threshold: .05 } },
  snapshotPathTemplate: '{testDir}/screenshots/{arg}-{platform}{ext}',
});
