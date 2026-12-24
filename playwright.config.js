import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.js',
  workers: 1,
  use: {
    baseURL: 'http://localhost:4173/billfolio/',
    launchOptions: { executablePath: process.env.CHROME_BIN || '/usr/bin/chromium' },
  },
  webServer: {
    command: 'npm run build && npx vite preview --bypass-lock --port 4173 --base /billfolio/',
    url: 'http://localhost:4173/billfolio/',
    reuseExistingServer: false,
  },
})
