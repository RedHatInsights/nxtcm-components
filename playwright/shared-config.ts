import type { PlaywrightTestConfig } from '@playwright/test';

/** Settings both suites share; each suite config merges it with `defineConfig(sharedConfig, …)`. */
export const sharedConfig: PlaywrightTestConfig = {
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  updateSnapshots: process.env.CI ? 'none' : 'missing',
  use: {
    serviceWorkers: 'block',
    trace: 'on-first-retry',
  },
};
