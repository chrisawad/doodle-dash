import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
const pages = process.env.PAGES_TEST === '1'
const base = process.env.VITE_BASE_PATH || '/doodle-dash/'
const url = pages ? 'http://127.0.0.1:4181' + base : 'http://127.0.0.1:3000/'
export default defineConfig({
  testDir: './tests',
  // Give the nine-screen native WebRTC test the CI runner to itself.
  workers: pages && process.env.CI ? 1 : undefined,
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: url,
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    },
  },
  webServer: pages
    ? {
        command: 'vite preview --host 127.0.0.1 --port 4181 --strictPort',
        env: { VITE_BASE_PATH: base },
        url,
      }
    : { command: 'npm start', url, reuseExistingServer: true },
})
