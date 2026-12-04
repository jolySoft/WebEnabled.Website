import { defineConfig, devices } from '@playwright/test';

// E2E_BASE_URL points the tests at a deployed site (a Cloudflare preview or
// production). Without it, they run against `vite preview` of the local build.
// An empty value counts as unset.
const deployedUrl = process.env.E2E_BASE_URL || undefined;
const port = 4173;
const ci = !!process.env.CI;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: [['list'], ['html', { open: ci ? 'never' : 'on-failure' }]],
  use: {
    baseURL: deployedUrl ?? `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    // The desktop width SPEC §14 names, 1440 px.
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      testIgnore: /phone\.spec\.ts/,
    },
    // A 390 × 844 touch phone (SPEC §8), in Chromium. WebKit is a follow-up: it
    // needs system libraries the developer machine and CI runners lack.
    {
      name: 'phone',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
      testMatch: /(phone|accessibility|audit)\.spec\.ts/,
    },
  ],
  // A deployed site needs no local server.
  ...(deployedUrl
    ? {}
    : {
        webServer: {
          // Serves the production build in dist/, so `npm run build` must run first.
          command: `npm run preview -- --port ${port} --strictPort`,
          url: `http://localhost:${port}`,
          // reuseExistingServer stays false (the default): a leftover server could hold an old build.
        },
      }),
});
