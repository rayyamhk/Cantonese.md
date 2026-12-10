import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { open } from './helpers';

test.describe('jyutping converter', () => {
  const converterPath = addresses.jyutpingConverter.path;

  // Punctuation that only to-jyutping's code contains, whatever its file is called
  const toJyutpingMarker = '⸱⸳⸺⸻';

  const getTextBox = (page: Page) =>
    page.getByRole('textbox', { name: '要轉換嘅文字' });

  // The Jyutping alone, the only monospaced paragraph
  const getPlainLine = (page: Page) => page.locator('main p.font-mono');

  test('should turn a sentence into Jyutping as it is typed', async ({
    page,
  }) => {
    await open(page, converterPath);

    await getTextBox(page).fill('我哋去銀行，Hello 123！');

    await expect(getPlainLine(page)).toHaveText(
      'ngo5 dei6 heoi3 ngan4 hong4, Hello 123!',
    );
  });

  test('should change both views to another reading of 行', async ({
    page,
  }) => {
    await open(page, converterPath);
    await getTextBox(page).fill('銀行');
    await expect(getPlainLine(page)).toHaveText('ngan4 hong4');

    await page
      .getByRole('button', { name: '行，而家讀 hong4，揀其他讀音' })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'haang4' })
      .click();

    await expect(getPlainLine(page)).toHaveText('ngan4 haang4');
    await expect(page.locator('main rt')).toHaveText(['ngan4', 'haang4']);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('should copy the Jyutping', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, converterPath);
    await getTextBox(page).fill('我哋');
    await expect(getPlainLine(page)).toHaveText('ngo5 dei6');

    await page.getByRole('button', { name: '複製' }).click();

    await expect(page.getByRole('button', { name: '已複製' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'ngo5 dei6',
    );
  });

  test('should say so when to-jyutping fails to load, and load it on 再試', async ({
    page,
  }) => {
    let isOffline = true;
    await page.route('**/*.js', async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (isOffline && body.includes(toJyutpingMarker)) {
        await route.abort();
      } else {
        await route.fulfill({ response, body });
      }
    });
    await open(page, converterPath);

    // Next's announcer of page changes is an alert too
    const failure = page
      .getByRole('alert')
      .filter({ hasText: '載入失敗，遲啲再試下。' });
    await expect(failure).toBeVisible();

    isOffline = false;
    await page.getByRole('button', { name: '再試' }).click();
    await getTextBox(page).fill('我');

    await expect(getPlainLine(page)).toHaveText('ngo5');
    await expect(failure).toHaveCount(0);
  });
});
