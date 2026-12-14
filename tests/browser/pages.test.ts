import fs from 'node:fs';
import path from 'node:path';
import { addresses } from '@/lib/addresses';
import { expect, test, waitForReact } from './fixtures';
import { skipFirstVisits } from './helpers';

const entryFiles = fs
  .readdirSync('src/contents/idioms')
  .filter((file) => file.endsWith('.md'));
const term = path.basename(entryFiles[0]!, '.md');

const { home, aboutUs, contribute, jyutpingPractice } = addresses;
const { jyutpingConverter, jyutpingLadder, jyutpingWordle } = addresses;
const list = addresses.idioms;
const entry = addresses.idiom(term);

const pages = [
  { name: 'home page', path: home.path, heading: '粵語文化' },
  { name: 'list page', path: list.path, heading: '歇後語' },
  { name: 'entry page', path: entry.path, heading: term },
  { name: 'about page', path: aboutUs.path, heading: '關於我哋' },
  { name: 'contribute page', path: contribute.path, heading: '點樣貢獻' },
  {
    name: 'Jyutping practice page',
    path: jyutpingPractice.path,
    heading: '粵拼練習',
  },
  {
    name: 'Jyutping converter page',
    path: jyutpingConverter.path,
    heading: '粵拼轉換器',
  },
  {
    name: 'Jyutping ladder page',
    path: jyutpingLadder.path,
    heading: '粵拼Ladder',
  },
  {
    name: 'Jyutping wordle page',
    path: jyutpingWordle.path,
    heading: '粵拼Wordle',
  },
  { name: '404 page', path: '/nothing', heading: '404', status: 404 },
];

// Goes on after a failed check, so that the error behind it is reported as well
const check = expect.configure({ soft: true });

pages.forEach(({ name, path, heading, status = 200 }) => {
  test(`${name} should open without problems`, async ({ page, problems }) => {
    await skipFirstVisits(page);
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    check(response?.status()).toBe(status);

    await check(
      page.getByRole('heading', { level: 1, name: heading }),
    ).toBeVisible();

    // React reports problems while it takes over the page
    await waitForReact(page, check);

    // Also once React has taken over, including links that are hidden for now
    const buttonLinks = page
      .getByRole('button', { includeHidden: true })
      .and(page.locator('[href]'));
    check(await buttonLinks.allTextContents()).toEqual([]);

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

pages
  .filter(({ status }) => status !== 404) // Next.js's own page, with no sections
  .forEach(({ name, path }) => {
    test(`${name} should space its sections alike`, async ({ page }) => {
      await page.goto(path);
      const paddings = await page.locator('main > *').evaluateAll((sections) =>
        sections.flatMap((section, index) => {
          const { paddingTop, paddingBottom } = getComputedStyle(section);
          return [
            ...(index > 0 ? [paddingTop] : []),
            ...(index < sections.length - 1 ? [paddingBottom] : []),
          ];
        }),
      );

      // Half the space between two sections, from each of them
      const half = test.info().project.name === 'phone' ? '24px' : '40px';
      expect(paddings.length).toBeGreaterThan(0);
      expect(new Set(paddings)).toEqual(new Set([half]));
    });
  });
