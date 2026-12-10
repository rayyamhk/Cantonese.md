import path from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    environment: 'jsdom',
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          // Beside the code, and in src/tests/unit until every test has moved
          include: ['src/**/*.test.{ts,tsx}', 'eslint/**/*.test.ts'],
          exclude: [
            ...configDefaults.exclude,
            'src/tests/site/**',
            'src/tests/browser/**',
          ],
          setupFiles: ['./src/testing/setup.ts'],
        },
      },
      {
        // Reads the built site, so it needs `pnpm build` first
        extends: true,
        test: {
          name: 'site',
          include: ['src/tests/site/**/*.test.ts'],
        },
      },
    ],
  },
});
