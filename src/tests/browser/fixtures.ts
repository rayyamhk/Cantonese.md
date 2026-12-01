import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

type Fixtures = {
  problems: string[];
};

export const test = base.extend<Fixtures>({
  // Other sites are never asked for anything, so the tests do not depend on them
  page: async ({ page, baseURL }, provide) => {
    await page.route(
      (url) => url.origin !== baseURL,
      (route) =>
        route.fulfill({ contentType: 'image/svg+xml', body: '<svg/>' }),
    );
    await provide(page);
  },

  // Everything that goes wrong on the page, from the moment it opens
  problems: async ({ page }, provide) => {
    const problems: string[] = [];

    page.on('pageerror', ({ message }) => problems.push(message));
    page.on('console', (message) => {
      if (message.type() === 'error') {
        problems.push(`${message.text()} ${message.location().url}`);
      }
    });

    await provide(problems);
  },
});
