import { defineConfig } from '@playwright/test';
import path from 'node:path';

import { projectsFor } from './playwright/browsers';
import { sharedConfig } from './playwright/shared-config';

// Shared screenshot baselines are only comparable in the pinned container.
const includeVisualTests = process.env.PLAYWRIGHT_INCLUDE_VISUAL_TESTS === 'true';

export default defineConfig(sharedConfig, {
  testMatch: '**/*.spec.ts',
  timeout: 30_000,
  snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}-{projectName}{ext}',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      threshold: 0.2,
      maxDiffPixels: 0,
    },
  },
  webServer: {
    cwd: __dirname,
    command: 'npx vite --config vite.e2e.config.ts',
    url: 'http://localhost:3200',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: projectsFor('e2e', {
    // A top-level testDir would become rootDir and shorten report file paths.
    testDir: path.join(__dirname, 'playwright/e2e'),
    // Device presets would otherwise override viewport and deviceScaleFactor.
    use: {
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
      colorScheme: 'light',
      locale: 'en-US',
      timezoneId: 'UTC',
      baseURL: 'http://localhost:3200',
    },
  }).map((project) =>
    // Baselines exist for Chromium only.
    includeVisualTests && project.name === 'e2e-chromium'
      ? project
      : { ...project, testIgnore: '**/*-visual.spec.ts' }
  ),
});
