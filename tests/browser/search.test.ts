import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { test } from './fixtures';
import { expectEntryPage, idiom, open } from './helpers';

// Opening it with Control or Meta and K is tested in Header.test.tsx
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
});
