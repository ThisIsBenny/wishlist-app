import { defineConfig, devices } from '@playwright/test'

// macOS ControlCenter (AirPlay) occupies port 5000 by default — allow
// overriding via E2E_PORT for local runs (app honours the PORT env).
const port = process.env.E2E_PORT || '5000'
const baseURL = `http://localhost:${port}`

export default defineConfig({
  globalSetup: require.resolve('./playwright.global-setup'),
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
    ['list'],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `VITE_API_BASEURL=/api npm run build && NODE_ENV=test JWT_SECRET=test-jwt-secret-at-least-32-characters-long!! PORT=${port} node dist/api/main.js`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300 * 1000,
  },
})
