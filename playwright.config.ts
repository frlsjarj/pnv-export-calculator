import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e', retries: 1, workers: 1,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:4173', trace: 'retain-on-failure', screenshot: 'only-on-failure', ...devices['Desktop Chrome'] },
  reporter: [['list'], ['html', { open: 'never' }]]
})
