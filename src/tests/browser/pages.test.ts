import fs from 'node:fs';
import path from 'node:path';
import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';

const entryFiles = fs
  .readdirSync('src/contents/idioms')
  .filter((file) => file.endsWith('.md'));
const term = path.basename(entryFiles[0]!, '.md');

const { home, aboutUs, contribute } = addresses;
const list = addresses.list('idioms');
const entry = addresses.entry({ contentType: 'idioms', fileName: term });

const pages = [
  { name: 'home page', path: home.path, heading: '粵語文化' },
  { name: 'list page', path: list.path, heading: '歇後語' },
  { name: 'entry page', path: entry.path, heading: term },
  { name: 'about page', path: aboutUs.path, heading: '關於我哋' },
  { name: 'contribute page', path: contribute.path, heading: '點樣貢獻' },
  { name: '404 page', path: '/nothing', heading: '404', status: 404 },
];

// Goes on after a failed check, so that the error behind it is reported as well
const check = expect.configure({ soft: true });

pages.forEach(({ name, path, heading, status = 200 }) => {
  test(`${name} should open without problems`, async ({ page, problems }) => {
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    check(response?.status()).toBe(status);

    await check(
      page.getByRole('heading', { level: 1, name: heading }),
    ).toBeVisible();

    // React marks every element that it takes over, and reports problems while it does
    await check
      .poll(() =>
        page.locator('h1').evaluateAll((all) => all.flatMap(Object.keys)),
      )
      .toContainEqual(expect.stringMatching(/^__react/));
    await page.evaluate(
      () => new Promise((resolve) => requestIdleCallback(resolve)),
    );

    // The browser reports the status of the 404 page itself
    check(problems).toEqual(
      status === 404 ? [expect.stringContaining('status of 404')] : [],
    );

    const html = page.locator('html');
    const widths = await html.evaluate(({ scrollWidth, clientWidth }) => ({
      scrollWidth,
      clientWidth,
    }));
    check(widths.scrollWidth).toBe(widths.clientWidth);
  });
});
