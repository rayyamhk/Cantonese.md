// What a reader does, with what they have: a mouse and a keyboard, or a touch screen

import fs from 'node:fs';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import matter from 'gray-matter';
import { addresses } from '@/lib/addresses';
import { expect, test, waitForReact } from './fixtures';

type Idiom = { term: string; termJyutping: string; answer: string };

const directory = 'src/contents/idioms';

const idioms = fs
  .readdirSync(directory)
  .filter((file) => file.endsWith('.md'))
  .map((file) => matter.read(path.join(directory, file)).data as Idiom);

const [idiom] = idioms as [Idiom, ...Idiom[]];

const listPath = addresses.list('idioms').path;

const getEntryPath = (term: string) =>
  addresses.entry({ contentType: 'idioms', fileName: term }).path;

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await waitForReact(page);
};

const expectEntryPage = async (page: Page, term: string) => {
  await expect(page).toHaveURL(getEntryPath(term));
  await expect(
    page.getByRole('heading', { level: 1, name: term }),
  ).toBeVisible();
};

const getCards = (page: Page) =>
  page.getByRole('button', { name: /^歇後語咭片/ });

const getTerms = (page: Page) =>
  getCards(page).evaluateAll((cards) =>
    cards.map((card) => card.ariaLabel!.replace('歇後語咭片: ', '')),
  );

const getPrevious = (page: Page) =>
  page.getByRole('button', { name: '去上一頁' });

const getNext = (page: Page) => page.getByRole('button', { name: '去下一頁' });

const expectOtherTerms = async (page: Page, terms: string[]) => {
  const areOthers = async () => {
    const newTerms = await getTerms(page);
    return (
      newTerms.length > 0 && !newTerms.some((term) => terms.includes(term))
    );
  };

  await expect.poll(areOthers).toBe(true);
};

const goToLastPage = async (page: Page, isMobile: boolean) => {
  if (isMobile) {
    await page.getByRole('combobox', { name: '選擇頁數' }).click();
    await page.getByRole('option').last().click();
  } else {
    await page.getByRole('button', { name: /^\d+$/ }).last().click();
  }

  await expect(page).toHaveURL(/page=/);
  return Number(new URL(page.url()).searchParams.get('page'));
};

// Playwright itself refuses to press a disabled button, whatever CSS does
const isPressable = (button: Locator) =>
  button.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { x, y, width, height } = element.getBoundingClientRect();
    const top = document.elementFromPoint(x + width / 2, y + height / 2);
    return element.contains(top);
  });

test.describe('search', () => {
  const getSearchBox = (page: Page) =>
    page.getByRole('combobox', { name: '搜尋 Cantonese.md' });

  const searchAndOpen = async (page: Page) => {
    await getSearchBox(page).fill(idiom.termJyutping.replace(/\d/g, ''));
    await page
      .getByRole('option', { name: `${idiom.term} ${idiom.answer}` })
      .click();
    await expectEntryPage(page, idiom.term);
  };

  test('should open by button and find an entry by Jyutping without tones', async ({
    page,
  }) => {
    await open(page, addresses.home.path);
    await page.getByRole('button', { name: /^開啟搜尋/ }).click();
    await searchAndOpen(page);
  });

  // Windows and Linux have Control, and a Mac has Meta
  ['Control+k', 'Meta+k'].forEach((shortcut) => {
    test(`should open with ${shortcut}`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'a phone has no keyboard');

      await open(page, addresses.home.path);
      await page.keyboard.press(shortcut);
      await expect(getSearchBox(page)).toBeFocused();
      await searchAndOpen(page);
    });
  });
});

test.describe('list', () => {
  test('should keep page 2 when reloaded, and leave the list with Back', async ({
    page,
  }) => {
    await open(page, addresses.home.path);
    await open(page, listPath);
    const terms = await getTerms(page);

    await getNext(page).click();
    await expect(page).toHaveURL(`${listPath}?page=2`);
    await expectOtherTerms(page, terms);
    const page2Terms = await getTerms(page);

    await page.reload();
    await expect.poll(() => getTerms(page)).toEqual(page2Terms);

    await page.goBack();
    await expect(page).toHaveURL(addresses.home.path);
  });

  test('should show the entries of another order from page 1', async ({
    page,
  }) => {
    await open(page, `${listPath}?page=2`);
    await page.getByRole('combobox', { name: '排序' }).click();
    await page.getByRole('option', { name: '粵拼 (A-Z)' }).click();
    await expect(page).toHaveURL(`${listPath}?sort=jyutping-asc`);

    const getJyutping = (term: string) =>
      idioms.find((other) => other.term === term)?.termJyutping;
    const sorted = idioms.map(({ termJyutping }) => termJyutping).sort();

    await expect(async () => {
      const terms = await getTerms(page);
      expect(terms).not.toEqual([]);
      expect(terms.map(getJyutping)).toEqual(sorted.slice(0, terms.length));
    }).toPass({ timeout: 5000 });
  });

  test('should show the rest of the entries on the last page', async ({
    page,
    isMobile,
  }) => {
    await open(page, listPath);
    const terms = await getTerms(page);
    const lastPage = await goToLastPage(page, isMobile);
    await expectOtherTerms(page, terms);

    const rest = idioms.length - terms.length * (lastPage - 1);
    expect(await getTerms(page)).toHaveLength(rest);
  });

  test('should only let readers press previous and next where there is a page', async ({
    page,
    isMobile,
  }) => {
    const expectPressable = (expected: { previous: boolean; next: boolean }) =>
      expect
        .poll(async () => ({
          previous: await isPressable(getPrevious(page)),
          next: await isPressable(getNext(page)),
        }))
        .toEqual(expected);

    await open(page, listPath);
    await expectPressable({ previous: false, next: true });

    await getNext(page).click();
    await expectPressable({ previous: true, next: true });

    await goToLastPage(page, isMobile);
    await expectPressable({ previous: true, next: false });

    await getPrevious(page).click();
    await expectPressable({ previous: true, next: true });
  });
});

test.describe('card', () => {
  test('should turn under the mouse or finger and lead to its entry', async ({
    page,
    isMobile,
  }) => {
    await open(page, listPath);
    const [term] = await getTerms(page);
    const { answer } = idioms.find((other) => other.term === term)!;
    const card = getCards(page).first();
    const heading = card.getByRole('heading');
    const link = card.getByText('深入瞭解');

    await expect(heading).toHaveText(term!);
    expect(await isPressable(link)).toBe(false);

    // Like a reader, presses the link once the card has finished turning
    const finishTurning = () =>
      card.evaluate((element) =>
        Promise.all(
          element
            .getAnimations({ subtree: true })
            .map(({ finished }) => finished),
        ),
      );

    if (isMobile) {
      await card.tap();
      await expect(heading).toHaveText(answer);
      await finishTurning();
      await link.tap();
    } else {
      await card.hover();
      await expect(heading).toHaveText(answer);
      await finishTurning();
      await link.click();
    }

    await expectEntryPage(page, term!);
  });

  test('should turn by keyboard and lead to its entry', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await open(page, listPath);
    const [term] = await getTerms(page);
    const card = getCards(page).first();

    await page.getByRole('combobox', { name: '排序' }).focus();
    await page.keyboard.press('Tab');
    await expect(card).toBeFocused();

    await page.keyboard.press(' ');
    await expect(card).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('aria-expanded', 'false');

    // The back cannot be reached before the card has turned
    await page.keyboard.press('Tab');
    await expect(getCards(page).nth(1)).toBeFocused();
    await page.keyboard.press('Shift+Tab');

    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(card.getByText('深入瞭解')).toBeFocused();
    await expect(card).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expectEntryPage(page, term!);
  });
});

test.describe('suggestions', () => {
  test('should be replaced when shuffled, without the current entry', async ({
    page,
  }) => {
    await open(page, getEntryPath(idiom.term));
    const terms = await getTerms(page);

    // Leaves one too few, so that the current entry would certainly be among them
    const others = idioms
      .map(({ term }) => term)
      .filter((term) => term !== idiom.term && !terms.includes(term))
      .slice(1, terms.length);

    await page.route('**/api/idioms.json', async (route) => {
      const response = await route.fetch();
      const entries = (await response.json()) as Idiom[];
      const json = entries.filter(({ term }) =>
        [idiom.term, ...others].includes(term),
      );
      await route.fulfill({ response, json });
    });

    await page.getByRole('button', { name: '換一批' }).click();
    await expect
      .poll(async () => (await getTerms(page)).sort())
      .toEqual(others.sort());
  });
});
