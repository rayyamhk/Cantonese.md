import type { Page } from '@playwright/test';
import { addresses } from '@/shared/lib/addresses';
import { expect, test } from './fixtures';
import { expectEntryPage, idiom, open } from './helpers';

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
