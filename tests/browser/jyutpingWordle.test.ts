import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { open, skipFirstVisits } from './helpers';

test.describe('jyutping wordle', () => {
  // The narrowest phone the site is made for
  test.use({ viewport: { width: 320, height: 640 } });

  const serveWordle = async (page: Page, skipTutorial = true) => {
    if (skipTutorial) {
      await skipFirstVisits(page);
    }
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({
        json: {
          '2026-12-14': '姜 goeng1',
          '2026-12-15': '餐 caan1',
        },
      }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          goeng1: { shown: '姜', characters: '薑姜' },
          gong1: { shown: '江', characters: '江' },
          hoeng1: { shown: '香', characters: '香' },
          hoeng2: { shown: '響', characters: '響' },
          hoeng3: { shown: '向', characters: '向' },
          caan1: { shown: '餐', characters: '餐' },
          caan2: { shown: '產', characters: '產' },
          caan4: { shown: '殘', characters: '殘' },
          can1: { shown: '親', characters: '親' },
          saan1: { shown: '山', characters: '山' },
          fung1: { shown: '風', characters: '風' },
        },
      }),
    );
  };

  // What is pushed out sideways, which nothing may be on a phone. Text only
  // for screen readers is clipped to a pixel on purpose, and confetti flies
  // inside a box that clips it on purpose.
  const getOverflows = (page: Page) =>
    page.getByRole('main').evaluate((main) =>
      [main, ...main.querySelectorAll('*')]
        .filter((part) => !part.matches('.sr-only, [data-confetti]'))
        .filter((part) => part.scrollWidth > part.clientWidth + 1)
        .filter((part) => getComputedStyle(part).overflowX !== 'visible')
        .map((part) => part.outerHTML.slice(0, 200)),
    );

  const stubSharing = (page: Page) =>
    page.evaluate(() => {
      const keep = (text = '') => {
        document.body.dataset['shared'] = text;
        return Promise.resolve();
      };
      navigator.share = (data) => keep(data?.text);
      navigator.clipboard.writeText = keep;
    });

  const getShared = (page: Page) =>
    page.evaluate(() => document.body.dataset['shared']);

  test('should show the interactive tutorial on first visit and stay closed on reload', async ({
    page,
    problems,
  }) => {
    await serveWordle(page, false);
    await open(page, addresses.jyutpingWordle.path);

    await expect(
      page.getByRole('heading', { name: '玩法（1 / 2）' }),
    ).toBeVisible();
    await page.getByRole('button', { name: '試玩一題' }).click();
    await page.getByRole('button', { name: '1 餐' }).click();
    await expect(page.getByText(/估中咗！餐 caan1/)).toBeVisible();
    await page.getByRole('button', { name: '開始今日挑戰' }).click();

    await page.reload();
    await expect(page.getByRole('heading', { name: /玩法/ })).not.toBeVisible();
    expect(problems).toEqual([]);
  });

  test('should play a 6-slot puzzle on a 320px phone without overflow, persist reload, share, and roll over at midnight', async ({
    page,
    problems,
  }) => {
    await serveWordle(page);
    await open(page, addresses.jyutpingWordle.path);

    await expect(
      page.getByText('第 348 題・2026年12月14日・5 個字母＋聲調'),
    ).toBeVisible();
    await expect(page.getByText(/^開發模式/)).toHaveCount(0);
    expect(await getOverflows(page)).toEqual([]);

    // Use starter word before guess 1 → pre-fills hoeng1 (香), never target goeng1
    await page.getByRole('button', { name: '唔知點開波？試個起手字' }).click();
    await expect(page.getByLabel('拼字預覽：香 hoeng1')).toBeVisible();
    await page.getByRole('button', { name: '提交' }).click();
    await expect(
      page.getByRole('button', { name: '唔知點開波？試個起手字' }),
    ).toHaveCount(0);

    // Reload mid-game keeps guess 1
    await page.reload();
    await expect(
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調正確）' }),
    ).toBeVisible();

    // Smart nudge on Hong Kong spelling mistake (foong1 → oo should be u)
    await page.keyboard.type('foong1');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText('粵拼冇 oo，寫 u。');

    // Clear draft and type goeng (stage-1 preview) then select tone 1 to win
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Backspace');
    }
    await page.keyboard.type('goeng');
    await expect(
      page.getByRole('button', { name: '選第 1 聲：姜' }),
    ).toBeVisible();
    await page.getByRole('button', { name: '選第 1 聲：姜' }).click();
    await page.keyboard.press('Enter');

    await expect(page.getByText('估中咗！用咗 2 / 6 次')).toBeVisible();
    await expect(page.getByText('同音字（goeng1）')).toBeVisible();
    await expect(page.getByText('易撈亂對比')).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // Share produces spoiler-free emoji grid
    await stubSharing(page);
    await page.getByRole('button', { name: '分享成績' }).click();
    const shared = await getShared(page);
    expect(shared).toContain('粵拼Wordle | Cantonese.md');
    expect(shared).toContain('2/6');
    expect(shared).not.toContain('姜');
    expect(shared).not.toContain('goeng1');

    // Roll past Hong Kong midnight → 展開新一日 loads 2026-12-15 (餐 caan1)
    await page.clock.setFixedTime(new Date('2026-12-15T00:00:01+08:00'));
    await expect(page.getByText('今日嘅Wordle出咗喇！')).toBeVisible();
    await page.getByRole('button', { name: '展開新一日' }).click();
    await expect(
      page.getByText('第 349 題・2026年12月15日・4 個字母＋聲調'),
    ).toBeVisible();

    expect(problems).toEqual([]);
  });

  test('should meet 4.5:1 contrast on green, yellow, and grey tiles and keys in light and dark mode', async ({
    page,
    problems,
  }) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({ json: { '2026-12-14': '餐 caan1' } }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          caan1: { shown: '餐', characters: '餐' },
          saan2: { shown: '散', characters: '散' },
          caan4: { shown: '殘', characters: '殘' },
        },
      }),
    );

    const measureContrasts = () =>
      page.evaluate(() => {
        const parseRgba = (
          colour: string,
        ): [number, number, number, number] => {
          const ctx = document.createElement('canvas').getContext('2d')!;
          ctx.fillStyle = colour;
          // Resolve any CSS color (including oklch) to sRGB via 1x1 canvas
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
          return [r!, g!, b!, a! / 255];
        };

        const composite = (
          fg: [number, number, number, number],
          bg: [number, number, number, number],
        ): [number, number, number] => {
          const a = fg[3];
          return [
            fg[0] * a + bg[0] * (1 - a),
            fg[1] * a + bg[1] * (1 - a),
            fg[2] * a + bg[2] * (1 - a),
          ];
        };

        const luminance = ([r, g, b]: [number, number, number]) => {
          const channel = (v: number) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          };
          return (
            0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
          );
        };

        const contrast = (fgCss: string, bgCss: string) => {
          const bg = parseRgba(bgCss);
          const fg = composite(parseRgba(fgCss), bg);
          const l1 = luminance(fg);
          const l2 = luminance([bg[0], bg[1], bg[2]]);
          const [bright, dark] = l1 > l2 ? [l1, l2] : [l2, l1];
          return (bright + 0.05) / (dark + 0.05);
        };

        const results: Array<{ name: string; ratio: number }> = [];
        // Submitted tiles (s=absent, a=correct, 2=present with 陰 mark, 4=absent with 陽 mark)
        const tiles = document.querySelectorAll<HTMLElement>(
          '[aria-label*="粵拼Wordle 拼字格"] [role="img"][aria-label]',
        );
        for (const tile of tiles) {
          const style = getComputedStyle(tile);
          const label = tile.getAttribute('aria-label') ?? '';
          results.push({
            name: `tile:${label}`,
            ratio: contrast(style.color, style.backgroundColor),
          });
          // Small 陰／陽 mark inside tone tile
          for (const span of tile.querySelectorAll('span')) {
            if (span.textContent === '陰' || span.textContent === '陽') {
              const markStyle = getComputedStyle(span);
              results.push({
                name: `mark:${label}`,
                ratio: contrast(markStyle.color, style.backgroundColor),
              });
            }
          }
        }
        // Coloured keyboard keys (letter + tone small character)
        const keys = document.querySelectorAll<HTMLElement>(
          '[aria-label="粵拼鍵盤"] button',
        );
        for (const key of keys) {
          const label = key.getAttribute('aria-label') ?? '';
          if (
            !/(正確|存在|唔喺入面|聲調正確|同組聲調|唔係呢組聲調)/.test(label)
          ) {
            continue;
          }
          const style = getComputedStyle(key);
          results.push({
            name: `key:${label}`,
            ratio: contrast(style.color, style.backgroundColor),
          });
          const smallChar = key.querySelectorAll('span')[1];
          if (smallChar) {
            const subStyle = getComputedStyle(smallChar);
            results.push({
              name: `key-sub:${label}`,
              ratio: contrast(subStyle.color, style.backgroundColor),
            });
          }
        }
        return results;
      });

    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({
        colorScheme: scheme,
        reducedMotion: 'reduce',
      });
      await open(page, addresses.jyutpingWordle.path);
      // Submit saan2 (grey s, green a/a/n, yellow 2 陰) and caan4 (grey 4 陽)
      if (scheme === 'light') {
        await page.keyboard.type('saan2');
        await page.keyboard.press('Enter');
        await page.keyboard.type('caan4');
        await page.keyboard.press('Enter');
      }
      // Wait for transition-colors to settle before reading computed styles
      await page.waitForTimeout(200);
      const ratios = await measureContrasts();
      expect(ratios.length).toBeGreaterThan(10);
      const failing = ratios.filter(({ ratio }) => ratio < 4.5);
      expect(failing, `${scheme} mode contrast failures`).toEqual([]);
    }

    expect(problems).toEqual([]);
  });

  test('should let Enter work on header links, 點樣玩, Tab-focused keys, clicked keys, and held Enter', async ({
    page,
    problems,
  }) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({ json: { '2026-12-14': '餐 caan1' } }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          caan1: { shown: '餐', characters: '餐' },
          saan1: { shown: '山', characters: '山' },
        },
      }),
    );

    // 1. Desktop viewport so header's 關於我哋 link is directly visible
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, addresses.jyutpingWordle.path);

    // Enter on focused 點樣玩 opens 玩法 dialog and does not submit an empty guess
    const helpButton = page.getByRole('button', { name: '點樣玩' });
    await helpButton.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('heading', { name: '玩法（1 / 2）' }),
    ).toBeVisible();
    await page.getByRole('button', { name: '直接開始' }).click();
    await expect(page.getByRole('status')).toHaveText('');
    await expect(page.getByText(/未打完/)).toHaveCount(0);

    // Enter on focused header link 關於我哋 navigates instead of submitting
    const aboutLink = page
      .getByRole('banner')
      .getByRole('link', { name: '關於我哋' });
    await aboutLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(addresses.aboutUs.path);

    // Return to Wordle
    await open(page, addresses.jyutpingWordle.path);

    // 2. Reaching an on-screen key by keyboard focus (Tab) lets Enter/Space press it
    const keyS = page.getByRole('button', { name: 's', exact: true });
    await keyS.focus();
    await page.keyboard.press('Enter');
    const keyA = page.getByRole('button', { name: 'a', exact: true });
    await keyA.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    // Finish typing 'n' and '1' by clicking on-screen keys
    await page.getByRole('button', { name: 'n', exact: true }).click();
    await page.getByRole('button', { name: '第 1 聲（詩，陰調）' }).click();
    await expect(page.getByLabel('拼字預覽：山 saan1')).toBeVisible();

    // 3. After clicking an on-screen key, physical Enter submits the guess (not re-typing key 1)
    //    AND holding Enter (repeat events) submits once without an empty-row error
    await page.keyboard.press('Enter');
    await page.evaluate(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          repeat: true,
          bubbles: true,
        }),
      );
    });
    await expect(
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調正確）' }),
    ).toBeVisible();
    await expect(page.getByText(/未打完/)).toHaveCount(0);

    expect(problems).toEqual([]);
  });

  test('should show the loss panel, X/6 share text, and persist the loss across reload after six wrong guesses', async ({
    page,
    problems,
  }) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({ json: { '2026-12-14': '餐 caan1' } }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          caan1: { shown: '餐', characters: '餐' },
          caan2: { shown: '產', characters: '產' },
          caan3: { shown: '燦', characters: '燦' },
          caan4: { shown: '殘', characters: '殘' },
          caan6: { shown: null, characters: '棧' },
          saan1: { shown: '山', characters: '山' },
          saan2: { shown: '散', characters: '散' },
        },
      }),
    );

    await open(page, addresses.jyutpingWordle.path);

    for (const guess of [
      'saan1',
      'saan2',
      'caan2',
      'caan3',
      'caan4',
      'caan6',
    ]) {
      await page.keyboard.type(guess);
      await page.keyboard.press('Enter');
    }

    await expect(page.getByText('差少少，聽日再挑戰！')).toBeVisible();
    await expect(page.getByText('餐', { exact: true })).toBeVisible();
    await expect(page.getByText('caan1', { exact: true })).toBeVisible();
    await expect(page.locator('[data-confetti="true"]')).toHaveCount(0);

    await stubSharing(page);
    await page.getByRole('button', { name: '分享成績' }).click();
    const shared = await getShared(page);
    expect(shared).toContain('X/6');
    expect(shared).not.toContain('餐');
    expect(shared).not.toContain('caan1');

    // Reloading still shows the loss panel
    await page.reload();
    await expect(page.getByText('差少少，聽日再挑戰！')).toBeVisible();
    await expect(page.getByText('餐', { exact: true })).toBeVisible();

    expect(problems).toEqual([]);
  });

  test('should submit on Enter after closing the first-visit tutorial, reopening 點樣玩, or typing from a focused header button', async ({
    page,
    problems,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({ json: { '2026-12-14': '餐 caan1' } }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          caan1: { shown: '餐', characters: '餐' },
          saan1: { shown: '山', characters: '山' },
          saan2: { shown: '散', characters: '散' },
        },
      }),
    );

    const openFirstVisit = async () => {
      await open(page, addresses.jyutpingWordle.path);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await expect(
        page.getByRole('heading', { name: '玩法（1 / 2）' }),
      ).toBeVisible();
    };

    const board = page.getByRole('group', { name: /粵拼Wordle 拼字格/ });
    const dialogHeading = page.getByRole('heading', { name: /玩法|試玩一題/ });

    // 1. First visit closed with 直接開始
    await openFirstVisit();
    await page.getByRole('button', { name: '直接開始' }).click();
    await expect(dialogHeading).not.toBeVisible();
    await expect(board).not.toBeFocused();
    await page.keyboard.type('caan1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('估中咗！用咗 1 / 6 次')).toBeVisible();
    await expect(dialogHeading).not.toBeVisible();

    // 2. First visit closed with 開始今日挑戰
    await openFirstVisit();
    await page.getByRole('button', { name: '試玩一題' }).click();
    await page.getByRole('button', { name: '1 餐' }).click();
    await page.getByRole('button', { name: '開始今日挑戰' }).click();
    await expect(dialogHeading).not.toBeVisible();
    await expect(board).not.toBeFocused();
    await page.keyboard.type('caan1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('估中咗！用咗 1 / 6 次')).toBeVisible();
    await expect(dialogHeading).not.toBeVisible();

    // 3. First visit closed with Escape
    await openFirstVisit();
    await page.keyboard.press('Escape');
    await expect(dialogHeading).not.toBeVisible();
    await expect(board).not.toBeFocused();
    await page.keyboard.type('caan1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('估中咗！用咗 1 / 6 次')).toBeVisible();
    await expect(dialogHeading).not.toBeVisible();

    // Reset saved game (keeping tutorial seen) to test reopening 點樣玩 and header focus
    await page.evaluate(() => localStorage.removeItem('jyutping-wordle:daily'));
    await page.reload();
    await expect(board).toBeVisible();
    await expect(board).not.toBeFocused();

    // 4. Opening 點樣玩 later and closing it, then typing and pressing Enter
    await page.getByRole('button', { name: '點樣玩' }).click();
    await expect(
      page.getByRole('heading', { name: '玩法（1 / 2）' }),
    ).toBeVisible();
    await page.getByRole('button', { name: '直接開始' }).click();
    await expect(dialogHeading).not.toBeVisible();
    await expect(board).not.toBeFocused();
    await page.keyboard.type('saan1');
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調正確）' }),
    ).toBeVisible();
    await expect(dialogHeading).not.toBeVisible();

    // 5. Header button has focus before player types
    const headerButton = page.getByRole('banner').getByRole('button').first();
    await headerButton.focus();
    await expect(headerButton).toBeFocused();
    await page.keyboard.type('saan2');
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('button', { name: '第 2 聲（史，陰調，同組聲調）' }),
    ).toBeVisible();

    // 6. With draft already holding letters, Enter on focused 點樣玩, on-screen key, and header link still activates them
    await page.keyboard.type('ca');
    await page.getByRole('button', { name: '點樣玩' }).focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('heading', { name: '玩法（1 / 2）' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialogHeading).not.toBeVisible();

    // Focusing an on-screen key with draft already holding 'ca' lets Enter press that key
    const keyA = page.getByRole('button', { name: 'a（正確）' });
    await keyA.focus();
    await page.keyboard.press('Enter');
    // Backspace from a focused button deletes a slot and moves focus to the board
    await page.getByRole('button', { name: '點樣玩' }).focus();
    await page.keyboard.press('Backspace');
    await expect(board).toBeFocused();

    // Focusing header link 關於我哋 with draft already holding 'ca' still navigates on Enter
    const aboutLink = page
      .getByRole('banner')
      .getByRole('link', { name: '關於我哋' });
    await aboutLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(addresses.aboutUs.path);

    expect(problems).toEqual([]);
  });

  test('should submit once when holding Enter on the Tab-focused on-screen 提交 key', async ({
    page,
    problems,
  }) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({ json: { '2026-12-14': '餐 caan1' } }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          caan1: { shown: '餐', characters: '餐' },
          saan1: { shown: '山', characters: '山' },
        },
      }),
    );

    await open(page, addresses.jyutpingWordle.path);
    await page.keyboard.type('saan1');

    const submitButton = page.getByRole('button', { name: '提交' });
    await submitButton.focus();
    await expect(submitButton).toBeFocused();

    // Holding Enter sends a non-repeat keydown followed by repeat keydowns
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');

    await expect(
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調正確）' }),
    ).toBeVisible();
    await expect(page.getByText(/未打完/)).toHaveCount(0);

    expect(problems).toEqual([]);
  });

  test('should explain close guesses only after win or loss, keep them on reload, leave share text clean, and fit 320px with five guesses explained', async ({
    page,
    problems,
  }) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({ json: { '2026-12-14': '你 nei5' } }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          nei5: { shown: '你', characters: '你餌' },
          lei5: { shown: '李', characters: '李' },
          lei2: { shown: '理', characters: '理' },
          nei1: { shown: '呢', characters: '呢' },
          nei2: { shown: null, characters: '膩' },
          nei4: { shown: '泥', characters: '泥' },
          nei3: { shown: '擬', characters: '擬' },
          lei4: { shown: '離', characters: '離' },
          hou2: { shown: '好', characters: '好' },
        },
      }),
    );

    await open(page, addresses.jyutpingWordle.path);

    // Guess 1: close guess lei5 — must not reveal explanation while playing
    await page.keyboard.type('lei5');
    await page.keyboard.press('Enter');
    await expect(page.getByText('你估過嘅近音')).toHaveCount(0);
    await expect(page.getByText(/好多人將 n 讀成 l/)).toHaveCount(0);
    await expect(page.getByRole('status')).not.toContainText(
      '好多人將 n 讀成 l',
    );

    // Four more close guesses, then win on guess 6
    for (const guess of ['nei1', 'nei2', 'nei3', 'lei2', 'nei5']) {
      await page.keyboard.type(guess);
      await page.keyboard.press('Enter');
    }

    await expect(page.getByText('估中咗！用咗 6 / 6 次')).toBeVisible();
    await expect(page.getByText('你估過嘅近音')).toBeVisible();
    await expect(
      page.getByText('lei5、lei2：好多人將 n 讀成 l。'),
    ).toBeVisible();
    await expect(
      page.getByText('nei1、nei3：「你」同「市」一樣，係第 5 聲。'),
    ).toBeVisible();
    await expect(
      page.getByText('nei2、lei2：2 升到高（史），5 升到中（市）。'),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // Share text must not leak explanations
    await stubSharing(page);
    await page.getByRole('button', { name: '分享成績' }).click();
    const shared = await getShared(page);
    expect(shared).not.toContain('你估過嘅近音');
    expect(shared).not.toContain('好多人將 n 讀成 l');

    // Reopening the same day still shows the explanations
    await page.reload();
    await expect(page.getByText('你估過嘅近音')).toBeVisible();
    await expect(
      page.getByText('lei5、lei2：好多人將 n 讀成 l。'),
    ).toBeVisible();

    // Loss path: 6 wrong guesses including close and unrelated guesses
    await page.evaluate(() => localStorage.removeItem('jyutping-wordle:daily'));
    await page.reload();
    for (const guess of ['hou2', 'lei5', 'nei1', 'nei2', 'nei3', 'nei4']) {
      await page.keyboard.type(guess);
      await page.keyboard.press('Enter');
    }
    await expect(page.getByText('差少少，聽日再挑戰！')).toBeVisible();
    await expect(page.getByText('你估過嘅近音')).toBeVisible();
    await expect(page.getByText('lei5：好多人將 n 讀成 l。')).toBeVisible();
    await expect(page.getByText(/hou2：/)).toHaveCount(0);

    // Reloading a lost game still shows the explanations
    await page.reload();
    await expect(page.getByText('你估過嘅近音')).toBeVisible();
    await expect(page.getByText('lei5：好多人將 n 讀成 l。')).toBeVisible();

    expect(problems).toEqual([]);
  });

  test('should show full similar-sound reasons without overflow at 320px', async ({
    page,
    problems,
  }) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/wordle-schedule.json', (route) =>
      route.fulfill({ json: { '2026-12-14': '山 saan1' } }),
    );
    await page.route('**/api/syllables.json', (route) =>
      route.fulfill({
        json: {
          saan1: { shown: '山', characters: '山' },
          san1: { shown: '身', characters: '身' },
          saam1: { shown: '三', characters: '三' },
        },
      }),
    );

    await open(page, addresses.jyutpingWordle.path);
    await page.keyboard.type('saan1');
    await page.keyboard.press('Enter');

    await expect(page.getByText('易撈亂對比')).toBeVisible();
    await expect(page.getByText('aa 長（三），a 短（心）。')).toBeVisible();
    await expect(
      page.getByText('收 m 要合埋嘴（三），收 n 唔使（山）。'),
    ).toBeVisible();
    await expect(page.getByText('長短元音')).toHaveCount(0);
    expect(await getOverflows(page)).toEqual([]);

    expect(problems).toEqual([]);
  });
});
