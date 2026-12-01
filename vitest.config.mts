import path from 'node:path';
import { defineConfig } from 'vitest/config';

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
          include: ['src/tests/unit/**/*.test.{ts,tsx}'],
          setupFiles: ['./src/tests/unit/setup.ts'],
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
