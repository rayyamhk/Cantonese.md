import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, test, waitForReact } from './fixtures';
import { open } from './helpers';

test.describe('theme', () => {
  // Notes the theme when the body began, before anything could be painted
  const noteFirstTheme = (page: Page) =>
    page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (document.body) {
          observer.disconnect();
          const html = document.documentElement;
          html.dataset['firstTheme'] = html.classList.contains('dark')
            ? 'dark'
            : 'light';
        }
      }).observe(document, { childList: true, subtree: true });
    });

  const expectTheme = async (page: Page, theme: 'light' | 'dark') => {
    const html = page.locator('html');
    await expect
      .poll(() =>
        html.evaluate((element) => element.classList.contains('dark')),
      )
      .toBe(theme === 'dark');
    await expect(html).toHaveCSS('color-scheme', theme);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
      'content',
      theme === 'dark' ? '#0a0a0a' : '#ffffff',
    );
  };

  for (const theme of ['light', 'dark'] as const) {
    test(`should be ${theme} from the first paint on a ${theme} device`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await noteFirstTheme(page);

      await open(page, addresses.home.path);

      await expect(page.locator('html')).toHaveAttribute(
        'data-first-theme',
        theme,
      );
      await expectTheme(page, theme);
    });
  }

  test('should change with the device while open', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, addresses.home.path);
    await expectTheme(page, 'light');

    await page.emulateMedia({ colorScheme: 'dark' });
    await expectTheme(page, 'dark');
  });

  const getSwitch = (page: Page) =>
    page.getByRole('combobox', { name: '切換顏色模式' });

  const getOption = (page: Page, choice: '淺色' | '深色' | '系統') =>
    page.getByRole('option', { name: choice, exact: true });

  const choose = async (page: Page, choice: '淺色' | '深色' | '系統') => {
    await getSwitch(page).click();
    await getOption(page, choice).click();
  };

  const expectChosen = async (page: Page, choice: '淺色' | '深色' | '系統') => {
    await getSwitch(page).click();
    await expect(getOption(page, choice)).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('Escape');
  };

  test('should line up each choice’s icon with its name', async ({ page }) => {
    await open(page, addresses.home.path);
    await getSwitch(page).click();

    for (const choice of ['淺色', '深色', '系統'] as const) {
      const offset = await getOption(page, choice).evaluate((option, name) => {
        const getMiddle = (box: DOMRect) => box.top + box.height / 2;
        const walker = document.createTreeWalker(option, NodeFilter.SHOW_TEXT);
        let text = walker.nextNode();
        while (text && text.textContent !== name) {
          text = walker.nextNode();
        }
        const range = document.createRange();
        range.selectNodeContents(text!);
        const icon = option.querySelector('svg')!;
        return Math.abs(
          getMiddle(icon.getBoundingClientRect()) -
            getMiddle(range.getBoundingClientRect()),
        );
      }, choice);
      expect(offset).toBeLessThan(1);
    }
  });

  for (const [device, choice, theme] of [
    ['light', '深色', 'dark'],
    ['dark', '淺色', 'light'],
  ] as const) {
    test(`should let the reader choose ${theme} on a ${device} device, and keep it`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: device });
      await open(page, addresses.home.path);
      await expectChosen(page, '系統');

      await choose(page, choice);
      await expectTheme(page, theme);
      await expectChosen(page, choice);

      await noteFirstTheme(page);
      await page.reload();
      await waitForReact(page);
      await expect(page.locator('html')).toHaveAttribute(
        'data-first-theme',
        theme,
      );
      await expectTheme(page, theme);
      await expectChosen(page, choice);
    });
  }

  test('should follow the device again once the reader chooses so', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page, addresses.home.path);
    await choose(page, '淺色');
    await expectTheme(page, 'light');

    await choose(page, '系統');
    await expectTheme(page, 'dark');

    await page.emulateMedia({ colorScheme: 'light' });
    await expectTheme(page, 'light');
  });

  test('should change in the reader’s other tabs too', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const otherPage = await page.context().newPage();
    await open(otherPage, addresses.list('idioms').path);
    await open(page, addresses.home.path);

    await choose(page, '深色');

    await expectTheme(otherPage, 'dark');
  });

  test('should let the reader choose by keyboard', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, addresses.home.path);
    await getSwitch(page).focus();

    // It opens on the current choice
    await page.keyboard.press('Enter');
    await expect(getOption(page, '系統')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');

    await expectTheme(page, 'dark');
    await expect(getSwitch(page)).toBeFocused();
  });
});
