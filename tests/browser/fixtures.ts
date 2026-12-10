import { expect, test as base, type Page } from '@playwright/test';

export { expect };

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

// React marks every element that it takes over, and runs its effects afterwards
export const waitForReact = async (page: Page, check = expect) => {
  await check
    .poll(() =>
      page.locator('h1').evaluateAll((all) => all.flatMap(Object.keys)),
    )
    .toContainEqual(expect.stringMatching(/^__react/));
  await page.evaluate(
    () => new Promise((resolve) => requestIdleCallback(resolve)),
  );
};
