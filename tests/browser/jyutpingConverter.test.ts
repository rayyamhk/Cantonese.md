import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { open } from './helpers';

test.describe('jyutping converter', () => {
  const converterPath = addresses.jyutpingConverter.path;

  const getTextBox = (page: Page) =>
    page.getByRole('textbox', { name: '要轉換嘅文字' });

  // The Jyutping alone, the only monospaced paragraph
  const getPlainLine = (page: Page) => page.locator('main p.font-mono');

  test('should read 行 by its context, over each character too', async ({
    page,
  }) => {
    await open(page, converterPath);

    await getTextBox(page).fill('銀行行街');

    await expect(getPlainLine(page)).toHaveText('ngan4 hong4 haang4 gaai1');
    await expect(page.locator('main rt')).toHaveText([
      'ngan4',
      'hong4',
      'haang4',
      'gaai1',
    ]);

    // Answered here, so that no test reaches cdn.cantonese.md
    const fetched = new Set<string>();
    await page.route('https://cdn.cantonese.md/jyutping/**', (route) => {
      fetched.add(new URL(route.request().url()).pathname);
      return route.fulfill({ status: 404 });
    });

    await page.getByRole('button', { name: '聽讀音' }).click();
    await expect
      .poll(() =>
        ['ngan4', 'hong4', 'haang4', 'gaai1'].map((syllable) =>
          fetched.has(`/jyutping/${syllable}.mp3`),
        ),
      )
      .toEqual([true, true, true, true]);
  });
});
