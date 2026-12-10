import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    environment: 'jsdom',
    // For `pnpm test:coverage`, which shows what the unit tests leave out
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}', 'eslint/**/*.mjs'],
      exclude: ['**/*.test.{ts,tsx}', 'src/testing/**'],
      reporter: ['text', 'html'],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          // Beside the code they test
          include: ['src/**/*.test.{ts,tsx}', 'eslint/**/*.test.ts'],
          setupFiles: ['./src/testing/setup.ts'],
        },
      },
      {
        // Reads the Markdown files in src/contents, not code
        extends: true,
        test: {
          name: 'contents',
          include: ['tests/contents/**/*.test.ts'],
        },
      },
      {
        // Reads the built site, so it needs `pnpm build` first
        extends: true,
        test: {
          name: 'site',
          include: ['tests/site/**/*.test.ts'],
        },
      },
    ],
  },
});
