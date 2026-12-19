import { defineConfig, devices } from '@playwright/test'

const ci = Boolean(process.env.CI)
// The app is served under BASE_PATH (e.g. /plano/ for the Pages build), so by default the tests
// derive their URL from it; E2E_BASE_URL overrides it.
const basePath = process.env.BASE_PATH ?? '/'
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:4173${basePath}`

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: ci ? 1 : 0,
  reporter: ci ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        // e.g. PW_CHANNEL=chrome to use an installed Chrome instead of the downloaded Chromium
        channel: process.env.PW_CHANNEL,
      },
    },
  ],
  webServer: {
    command: ci ? 'pnpm preview --port 4173 --strictPort' : 'pnpm dev --port 4173 --strictPort',
    url: baseURL,
    reuseExistingServer: !ci,
    timeout: 120_000,
  },
})
