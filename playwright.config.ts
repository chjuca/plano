import { defineConfig, devices } from '@playwright/test'

const ci = Boolean(process.env.CI)
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:4173/'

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
