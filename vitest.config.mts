import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/tests/**/*.test.{ts,tsx}'],
          exclude: ['src/tests/site/**'],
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
