import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';

test.describe('the home page, without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const { name, path } of [
    { name: '玩今日嘅Ladder', path: addresses.jyutpingLadder.path },
    { name: '粵拼練習', path: addresses.jyutpingPractice.path },
  ]) {
    test(`should lead to a game of 粵拼 with ${name}`, async ({ page }) => {
      await page.goto(addresses.home.path);
      const invitation = page
        .getByRole('main')
        .locator('> *')
        .filter({
          has: page.getByRole('heading', {
            name: '你講咗咁多年廣東話，識唔識拼？',
          }),
        });
      await invitation.getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(path);
    });
  }
});
