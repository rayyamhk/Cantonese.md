import { defineConfig, devices } from '@playwright/test';

const port = 4100; // Not that of `pnpm dev` or `pnpm start`
const isCI = !!process.env['CI'];

// Opens the built site in a real browser, so it needs `pnpm build` first
export default defineConfig({
  testDir: 'src/tests/browser',
  fullyParallel: true,
  forbidOnly: isCI,
  // Both as Playwright advises for CI
  workers: isCI ? 1 : undefined,
  globalTimeout: isCI ? 4 * 60 * 1000 : undefined,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'zh-HK',
    timezoneId: 'Asia/Hong_Kong', // Not that of CI, which builds the site in UTC
    actionTimeout: 5000, // Reports the step that cannot be done
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'phone',
      // As narrow as phones get
      use: { ...devices['Pixel 7'], viewport: { width: 320, height: 640 } },
    },
  ],
  webServer: {
    command: 'pnpm start',
    env: { PORT: String(port) },
    port,
    reuseExistingServer: false,
  },
});
