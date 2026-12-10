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
      coverage: {
        provider: 'v8',
        include: ['packages/*/src/**/*.{ts,tsx}'],
        exclude: [
          '**/*.d.ts',
          '**/*.{test,spec}.{ts,tsx}',
          '**/*.{story,stories}.{ts,tsx}',
          '**/*.{fixtures,spec-helpers,stories.helpers,story-data,test-data}.{ts,tsx}',
          '**/test/**',
          '**/test-helpers.ts',
          '**/*{StorybookHelpers,CtSpecHelpers}.tsx',
        ],
        reporter: ['text-summary', 'html', 'lcov'],
        reportsDirectory: './coverage/unit',
      },
    },
  })
);
