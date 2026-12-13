import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { skipFirstVisits } from './helpers';

// /jyutping was 粵拼練習 before it moved: see docs/adr/0003
test('should send /jyutping to 粵拼練習 for now', async ({ page }) => {
  await skipFirstVisits(page);
  await page.goto('/jyutping');

  await expect(page).toHaveURL(addresses.jyutpingPractice.path);
  await expect(
    page.getByRole('heading', { level: 1, name: '粵拼練習' }),
  ).toBeVisible();
});
