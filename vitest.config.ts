import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    root: __dirname,
    test: {
      environment: 'jsdom',
      globals: true,
      include: ['packages/**/*.test.{ts,tsx}', 'scripts/**/*.test.js', 'utils/**/*.test.js'],
    },
  })
);
