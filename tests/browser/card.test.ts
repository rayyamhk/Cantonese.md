import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import {
  expectEntryPage,
  getCards,
  getTerms,
  idioms,
  isPressable,
  open,
} from './helpers';

test.describe('card', () => {
  test('should turn under the mouse or finger and lead to its entry', async ({
    page,
    isMobile,
  }) => {
    await open(page, addresses.home.path);
    const [term] = await getTerms(page);
    const { answer } = idioms.find((other) => other.term === term)!;
    const card = getCards(page).first();
    const heading = card.getByRole('heading');
    const link = card.getByText('了解多啲');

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

  // Its paper is blended with the page's card colour, so it darkens with the page
  test('should darken its paper and text with the page', async ({ page }) => {
    await open(page, addresses.home.path);
    const card = getCards(page).first();
    const heading = card.getByRole('heading');

    const getPaper = () =>
      card
        .locator('[data-slot="card"]')
        .first()
        .evaluate((paper) => {
          const probe = document.createElement('div');
          probe.className = 'bg-card';
          document.body.append(probe);
          const cardColour = getComputedStyle(probe).backgroundColor;
          probe.remove();

          const style = getComputedStyle(paper);
          return {
            hasPaper: style.backgroundImage.includes('card_bg'),
            blend: style.backgroundBlendMode,
            hasCardColour: style.backgroundColor === cardColour,
          };
        });

    const getTextColours = () =>
      heading.evaluate((element) => ({
        heading: getComputedStyle(element).color,
        page: getComputedStyle(document.body).color,
      }));

    const paper = { hasPaper: true, blend: 'multiply', hasCardColour: true };

    expect(await getPaper()).toEqual(paper);
    const light = await getTextColours();
    expect(light.heading).toBe(light.page);

    await page.evaluate(() => document.documentElement.classList.add('dark'));

    expect(await getPaper()).toEqual(paper);
    const dark = await getTextColours();
    expect(dark.heading).toBe(dark.page);
    expect(dark.heading).not.toBe(light.heading);
  });
});
