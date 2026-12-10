import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { open } from './helpers';

test.describe('jyutping hub', () => {
  test('should lead to 粵拼練習 from its card', async ({ page, isMobile }) => {
    await open(page, addresses.jyutping.path);
    const card = page.getByRole('link', { name: /粵拼練習/ });

    if (isMobile) {
      await card.tap();
    } else {
      await card.click();
    }

    await expect(page).toHaveURL(addresses.jyutpingPractice.path);
    await expect(
      page.getByRole('heading', { level: 1, name: '粵拼練習' }),
    ).toBeVisible();
    await expect(page.getByRole('textbox').first()).toBeVisible();
  });
});
