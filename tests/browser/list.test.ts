import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { getTerms, isPressable, listPath, open } from './helpers';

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
