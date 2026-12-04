import { defineConfig } from '@playwright/test'

// Deployed-environment config: runs a READ-ONLY smoke suite against the live Render deployment.
//   npm run test:production                      (uses PRODUCTION_URL below)
//   PRODUCTION_URL=https://other-host npm run test:production
//
// Deliberately separate from playwright.config.js. The full e2e suite (tests/e2e) resets and re-seeds
// its database before every test and boots its own server, so it must NEVER be pointed at production
// (production returns 403 for /api/reset by design, and the suite's DB guard would refuse anyway).
// The suite in tests/production only does GET requests and UI navigation: no forms are submitted.
export const PRODUCTION_URL = 'https://inventory-management-system-dkm2.onrender.com'

export default defineConfig({
  testDir: './tests/production',
  fullyParallel: false,
  workers: 1,
  retries: 1, // a free-tier Render instance may still be waking up on the first request
  forbidOnly: true,
  timeout: 90_000, // allow for a cold start (free instances sleep after 15 minutes idle)
  expect: { timeout: 15_000 },
  // Tracked in git so reviewers can open it without running anything (like evidence/playwright/).
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'evidence/production/playwright-report' }]],
  outputDir: 'test-results/production',
  use: {
    baseURL: process.env.PRODUCTION_URL || PRODUCTION_URL,
    locale: 'en-US',
    headless: false, // project rule: Playwright runs in a visible browser
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'production-chromium', use: { browserName: 'chromium' } }],
  // No webServer: the app under test is already deployed.
})
