import { defineConfig } from '@playwright/test';

import { projectsFor } from './playwright/browsers';
import { sharedConfig } from './playwright/shared-config';

const parsedPort = Number(process.env.STRYKER_CT_PORT ?? 3100);
const galleryPort = Number.isFinite(parsedPort) ? parsedPort : 3100;

export default defineConfig(sharedConfig, {
  testDir: __dirname,
  testMatch: [
    'playwright/gallery/gallery.spec.ts',
    'packages/nxtcm-dashboard/src/**/*.spec.tsx',
    'packages/nxtcm-rosa-hcp-wizard/src/**/*.spec.tsx',
  ],
  timeout: 10 * 1000,
  use: {
    baseURL: `http://127.0.0.1:${galleryPort}`,
  },
  webServer: {
    cwd: __dirname,
    command: `npx vite --config playwright/vite.config.ts --host 127.0.0.1 --port ${galleryPort}`,
    port: galleryPort,
    reuseExistingServer: !process.env.CI && !process.env.STRYKER_CT_CACHE_DIR,
    timeout: 120_000,
    stdout: process.env.QUIET === 'true' ? 'ignore' : 'pipe',
    stderr: 'pipe',
  },
  // WebKit's first page load on CI can exceed the default 10s.
  projects: projectsFor('components').map((project) =>
    project.name === 'components-webkit' ? { ...project, timeout: 20 * 1000 } : project
  ),
});
