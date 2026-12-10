import { expect, test } from './fixtures';
import {
  expectEntryPage,
  getCards,
  getTerms,
  idioms,
  isPressable,
  listPath,
  open,
} from './helpers';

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

  // Its paper is blended with the page's card colour, so it darkens with the page
  test('should darken its paper and text with the page', async ({ page }) => {
    await open(page, listPath);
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
