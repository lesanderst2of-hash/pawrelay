import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: '.',
  testMatch: 'browser.spec.mjs',
  timeout: 45000,
  workers: 2,
  outputDir: '../../local-run/e2e',
  reporter: 'list',
  use: { headless: true, actionTimeout: 6000, locale: 'en-US', reducedMotion: 'reduce' },
  projects: ['chromium', 'webkit'].map((browserName) => ({ name: browserName, use: { browserName } })),
})
