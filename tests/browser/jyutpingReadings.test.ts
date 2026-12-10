import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { expectEntryPage, getEntryPath, idiom, idioms, open } from './helpers';

test.describe('jyutping readings', () => {
  // Punctuation that only to-jyutping's code contains, whatever its file is called
  const toJyutpingMarker = '⸱⸳⸺⸻';

  const countToJyutpingDownloads = (page: Page) => {
    let count = 0;
    page.on('response', async (response) => {
      if (
        response.request().resourceType() === 'script' &&
        (await response.text()).includes(toJyutpingMarker)
      ) {
        count += 1;
      }
    });
    return () => count;
  };

  const getToggle = (page: Page) =>
    page.getByRole('button', { name: '顯示粵拼' });

  const getReadings = (page: Page) => page.locator('ruby');

  const getArticleReadings = (page: Page) =>
    page.getByRole('article').locator('ruby');

  // Where each character of the first paragraph and its reading are drawn,
  // and where the paragraph's first full-width comma is
  const measureFirstParagraph = (page: Page) =>
    page
      .getByRole('article')
      .locator('p')
      .filter({ has: page.locator('ruby') })
      .first()
      .evaluate((paragraph) => {
        const boxOf = (node: Node, start = 0, end = 1) => {
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, end);
          return range.getBoundingClientRect();
        };

        const characters = Array.from(
          paragraph.querySelectorAll('ruby'),
          (ruby) => {
            const reading = ruby.querySelector('rt')!;
            return {
              character: boxOf(ruby.firstChild!).toJSON() as DOMRect,
              reading: reading.getBoundingClientRect().toJSON() as DOMRect,
              fontSize: parseFloat(getComputedStyle(reading).fontSize),
            };
          },
        );

        const walker = document.createTreeWalker(
          paragraph,
          NodeFilter.SHOW_TEXT,
        );
        let comma: DOMRect | undefined;
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const index = node.textContent!.indexOf('，');
          if (index >= 0 && !node.parentElement!.closest('ruby')) {
            comma = boxOf(node, index, index + 1).toJSON() as DOMRect;
            break;
          }
        }

        return { characters, comma };
      });

  const openOtherEntry = async (page: Page) => {
    const other = idioms[1]!;
    await page.getByRole('button', { name: /^開啟搜尋/ }).click();
    await page
      .getByRole('combobox', { name: '搜尋 Cantonese.md' })
      .fill(other.termJyutping);
    await page
      .getByRole('option', { name: `${other.term} ${other.answer}` })
      .click();
    await expectEntryPage(page, other.term);
  };

  test('should start off, and download to-jyutping only once pressed', async ({
    page,
  }) => {
    const getDownloads = countToJyutpingDownloads(page);
    await open(page, getEntryPath(idiom.term));
    await page.waitForLoadState('networkidle');

    await expect(getToggle(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(getReadings(page)).toHaveCount(0);
    expect(getDownloads()).toBe(0);

    await getToggle(page).click();
    await expect(getToggle(page)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(getDownloads).toBe(1);
  });

  // The pressed toggle against the page's primary colours, once its colours stop changing
  const getPressedColours = (page: Page) =>
    getToggle(page).evaluate(async (toggle) => {
      await Promise.all(toggle.getAnimations().map(({ finished }) => finished));
      const probe = document.createElement('div');
      probe.className = 'bg-primary text-primary-foreground';
      document.body.append(probe);
      const primary = getComputedStyle(probe);
      const expected = {
        background: primary.backgroundColor,
        text: primary.color,
      };
      probe.remove();
      const style = getComputedStyle(toggle);
      return {
        expected,
        actual: { background: style.backgroundColor, text: style.color },
      };
    });

  for (const theme of ['light', 'dark'] as const) {
    test(`should look pressed once pressed, in ${theme} mode`, async ({
      page,
      isMobile,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await open(page, getEntryPath(idiom.term));
      await getToggle(page).click();
      await expect(getToggle(page)).toHaveAttribute('aria-pressed', 'true');

      if (!isMobile) {
        await getToggle(page).hover();
        const hovered = await getPressedColours(page);
        expect(hovered.actual).toEqual(hovered.expected);
      }

      await page.mouse.move(0, 0);
      const resting = await getPressedColours(page);
      expect(resting.actual).toEqual(resting.expected);
    });
  }

  test('should show each reading of the article above its character, legibly, and none elsewhere', async ({
    page,
  }) => {
    await open(page, getEntryPath(idiom.term));
    await getToggle(page).click();
    await expect(getArticleReadings(page).first()).toBeVisible();

    // Nothing outside the article, such as the hero, gets readings
    expect(await getReadings(page).count()).toBe(
      await getArticleReadings(page).count(),
    );

    const { characters, comma } = await measureFirstParagraph(page);

    characters.forEach(({ character, reading, fontSize }) => {
      // A character's box includes empty space above the character itself
      expect(reading.bottom).toBeLessThanOrEqual(
        character.top + character.height / 4,
      );
      expect(
        Math.abs(
          reading.left +
            reading.width / 2 -
            (character.left + character.width / 2),
        ),
      ).toBeLessThan(2);
      expect(fontSize).toBeGreaterThanOrEqual(11);
    });

    // Readings on one line never run into each other
    characters.slice(1).forEach(({ reading }, index) => {
      const previous = characters[index]!.reading;
      if (Math.abs(previous.top - reading.top) < 1) {
        expect(reading.left).toBeGreaterThanOrEqual(previous.right);
      }
    });

    // Punctuation stays level with the characters, not with the readings
    expect(comma).toBeDefined();
    const [{ character }] = characters as [(typeof characters)[number]];
    expect(Math.abs(comma!.bottom - character.bottom)).toBeLessThan(4);
  });

  test('should keep the names of the headings and links of the article', async ({
    page,
  }) => {
    // What Chrome itself tells screen readers, which Playwright's own
    // reckoning of names does not always match
    const getNames = async () => {
      const session = await page.context().newCDPSession(page);
      const { nodes } = await session.send('Accessibility.getFullAXTree');
      return nodes
        .filter(({ role }) => ['heading', 'link'].includes(role?.value))
        .map(({ role, name }) => `${role!.value}: ${name?.value}`);
    };

    const withLink = idioms.find(({ content }) => /\]\(http/.test(content))!;
    await open(page, getEntryPath(withLink.term));
    const names = await getNames();

    await getToggle(page).click();
    await expect(getArticleReadings(page).first()).toBeVisible();
    expect(await getNames()).toEqual(names);
  });

  test('should say so at once when to-jyutping fails to load, and load it when pressed again', async ({
    page,
    context,
  }) => {
    await open(page, getEntryPath(idiom.term));
    await page.waitForLoadState('networkidle');

    // Next's announcer of page changes is an alert too
    const failure = page
      .getByRole('alert')
      .filter({ hasText: '載入粵拼失敗，請再試' });

    await context.setOffline(true);
    await getToggle(page).click();
    await expect(failure).toBeVisible();
    await expect(getToggle(page)).toHaveAttribute('aria-pressed', 'false');

    await context.setOffline(false);
    await getToggle(page).click();
    await expect(getArticleReadings(page).first()).toBeVisible();
    await expect(failure).toHaveCount(0);
  });

  test('should be off on another entry, and not download to-jyutping again', async ({
    page,
  }) => {
    const getDownloads = countToJyutpingDownloads(page);
    await open(page, getEntryPath(idiom.term));
    await getToggle(page).click();
    await expect.poll(getDownloads).toBe(1);

    await openOtherEntry(page);
    await expect(getToggle(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(getReadings(page)).toHaveCount(0);

    await getToggle(page).click();
    await expect(getArticleReadings(page).first()).toBeVisible();
    expect(getDownloads()).toBe(1);
  });
});
