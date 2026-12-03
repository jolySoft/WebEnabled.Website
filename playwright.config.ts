import { defineConfig, devices } from '@playwright/test';

// E2E_BASE_URL points the tests at a deployed site (a Cloudflare preview or
// production). Without it, they run against `vite preview` of the local build.
// An empty value counts as unset.
const deployedUrl = process.env.E2E_BASE_URL || undefined;
const port = 4173;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'on-failure' }]],
  use: {
    baseURL: deployedUrl ?? `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  // Chromium only for now; slice 13 adds WebKit and a phone viewport.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // A deployed site needs no local server.
  ...(deployedUrl
    ? {}
    : {
        webServer: {
          // Serves the production build in dist/, so `npm run build` must run first.
          command: `npm run preview -- --port ${port} --strictPort`,
          url: `http://localhost:${port}`,
          // Always serve the current dist/: a leftover server could hold an old build.
          reuseExistingServer: false,
        },
      }),
});
