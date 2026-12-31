import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { ASSIST_KEYBOARD_NAME } from '@/testing/assistKeys';
import { expect, test } from './fixtures';
import {
  getOverflows,
  getShared,
  open,
  skipFirstVisits,
  stubSharing,
} from './helpers';

test.describe('jyutdle', () => {
  // The narrowest phone the site is made for
  test.use({ viewport: { width: 320, height: 640 } });

  const serveJyutdle = async (page: Page, skipTutorial = true) => {
    if (skipTutorial) {
      await skipFirstVisits(page);
    }
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/jyutdle-schedule.json', (route) =>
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

  test('should show the interactive tutorial on first visit and stay closed on reload', async ({
    page,
    problems,
  }) => {
    await serveJyutdle(page, false);
    await open(page, addresses.jyutdle.path);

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
    await serveJyutdle(page);
    await open(page, addresses.jyutdle.path);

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
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調啱）' }),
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

    await expect(page.getByText('估中咗！用咗 2 次')).toBeVisible();
    await expect(
      page.getByRole('group', { name: '第 1 次估' }).getByText('香'),
    ).toBeVisible();
    await expect(
      page.getByRole('group', { name: '第 2 次估' }).getByText('姜'),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // Share produces spoiler-free emoji grid
    await stubSharing(page);
    await page.getByRole('button', { name: '分享成績' }).click();
    const shared = await getShared(page);
    expect(shared).toContain('粵拼Jyutdle | Cantonese.md');
    expect(shared).toContain('2/6');
    expect(shared).not.toContain('姜');
    expect(shared).not.toContain('goeng1');

    // Roll past Hong Kong midnight → 即刻玩 loads 2026-12-15 (餐 caan1)
    await page.clock.setFixedTime(new Date('2026-12-15T00:00:01+08:00'));
    await expect(page.getByText('今日嘅Jyutdle出咗喇！')).toBeVisible();
    await page.getByRole('button', { name: '即刻玩' }).click();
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
    await page.route('**/api/jyutdle-schedule.json', (route) =>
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
          '[aria-label*="Jyutdle 拼字格"] [role="img"][aria-label]',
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
            !/(啱位|喺入面但錯位|唔喺入面|聲調啱|同組聲調|唔係呢組聲調)/.test(
              label,
            )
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
      await open(page, addresses.jyutdle.path);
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
    await page.route('**/api/jyutdle-schedule.json', (route) =>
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
    await open(page, addresses.jyutdle.path);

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

    // Return to Jyutdle
    await open(page, addresses.jyutdle.path);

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
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調啱）' }),
    ).toBeVisible();
    await expect(page.getByText(/未打完/)).toHaveCount(0);

    expect(problems).toEqual([]);
  });

  // The built site is the one that goes live, and may only log events there
  test('should request nothing from the event log away from cantonese.md, as a whole game is played', async ({
    page,
    problems,
  }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(request.url()));
    await serveJyutdle(page);
    await open(page, addresses.jyutdle.path);

    await page.keyboard.type('hoeng1');
    await page.keyboard.press('Enter');
    await page.keyboard.type('goeng1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('估中咗！用咗 2 次')).toBeVisible();

    // Asked for by the test itself, to know that such a request would be seen,
    // and that any the game had made came before it
    await page.evaluate(() =>
      fetch('/api/tally?by=test', { method: 'POST', keepalive: true }),
    );
    const isTally = (url: string) => new URL(url).pathname === '/api/tally';
    await expect.poll(() => requested.filter(isTally)).toHaveLength(1);
    expect(requested.filter(isTally)[0]).toMatch(/\?by=test$/);
    // The browser itself reports that the built site has no Function
    expect(problems.filter((problem) => !problem.includes('by=test'))).toEqual(
      [],
    );
  });

  test('should show the loss panel, X/6 share text, and persist the loss across reload after six wrong guesses', async ({
    page,
    problems,
  }) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00+08:00'));
    await page.route('**/api/jyutdle-schedule.json', (route) =>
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

    await open(page, addresses.jyutdle.path);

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
    await page.route('**/api/jyutdle-schedule.json', (route) =>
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
      await open(page, addresses.jyutdle.path);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await expect(
        page.getByRole('heading', { name: '玩法（1 / 2）' }),
      ).toBeVisible();
    };

    const board = page.getByRole('group', { name: /Jyutdle 拼字格/ });
    const dialogHeading = page.getByRole('heading', { name: /玩法|試玩一題/ });

    // 1. First visit closed with 直接開始
    await openFirstVisit();
    await page.getByRole('button', { name: '直接開始' }).click();
    await expect(dialogHeading).not.toBeVisible();
    await expect(board).not.toBeFocused();
    await page.keyboard.type('caan1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('估中咗！用咗 1 次')).toBeVisible();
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
    await expect(page.getByText('估中咗！用咗 1 次')).toBeVisible();
    await expect(dialogHeading).not.toBeVisible();

    // 3. First visit closed with Escape
    await openFirstVisit();
    await page.keyboard.press('Escape');
    await expect(dialogHeading).not.toBeVisible();
    await expect(board).not.toBeFocused();
    await page.keyboard.type('caan1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('估中咗！用咗 1 次')).toBeVisible();
    await expect(dialogHeading).not.toBeVisible();

    // Reset saved game (keeping tutorial seen) to test reopening 點樣玩 and header focus
    await page.evaluate(() => localStorage.removeItem('jyutdle:daily'));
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
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調啱）' }),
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
    const keyA = page.getByRole('button', { name: 'a（啱位）' });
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
    await page.route('**/api/jyutdle-schedule.json', (route) =>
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

    await open(page, addresses.jyutdle.path);
    await page.keyboard.type('saan1');

    const submitButton = page.getByRole('button', { name: '提交' });
    await submitButton.focus();
    await expect(submitButton).toBeFocused();

    // Holding Enter sends a non-repeat keydown followed by repeat keydowns
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');

    await expect(
      page.getByRole('button', { name: '第 1 聲（詩，陰調，聲調啱）' }),
    ).toBeVisible();
    await expect(page.getByText(/未打完/)).toHaveCount(0);

    expect(problems).toEqual([]);
  });

  test('should play a guess with 輔助鍵盤 on a 320px phone with no overflow and keep it on after a reload', async ({
    page,
    problems,
  }) => {
    await serveJyutdle(page);
    await open(page, addresses.jyutdle.path);

    const toggle = page.getByRole('button', { name: '輔助鍵盤' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    // Step 1: 聲母 — no overflow
    await expect(
      page.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // Tap h → Step 2a: 韻母 nuclei — no overflow
    await page.getByRole('button', { name: '聲母 h' }).click();
    await expect(
      page.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // Tap oe → Step 2b: 韻母 codas — no overflow
    await page.getByRole('button', { name: '韻母 oe' }).click();
    await expect(
      page.getByRole('button', { name: '韻尾 ng（oeng）' }),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // Tap ng (oeng) → Step 3: 聲調 — no overflow
    await page.getByRole('button', { name: '韻尾 ng（oeng）' }).click();
    await expect(
      page.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // Tap tone 1 and submit hoeng1 (香)
    await page.getByRole('button', { name: '第 1 聲（詩，陰調）' }).click();
    await page.getByRole('button', { name: '提交' }).click();

    await expect(
      page.getByRole('group', { name: '第 1 次估' }).getByText('香'),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '聲母 h（唔喺入面）' }),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    // The switch is kept: after a reload it is still on
    await page.reload();
    await expect(
      page.getByRole('button', { name: '輔助鍵盤' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('group', { name: ASSIST_KEYBOARD_NAME }),
    ).toBeVisible();

    expect(problems).toEqual([]);
  });

  // One setting for the reader, whichever game it was turned on in
  test('should share 輔助鍵盤 with 粵拼練習 both ways', async ({
    page,
    problems,
  }) => {
    await serveJyutdle(page);
    const toggle = page.getByRole('button', { name: '輔助鍵盤' });

    await open(page, addresses.jyutpingPractice.path);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await open(page, addresses.jyutdle.path);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await open(page, addresses.jyutpingPractice.path);
    await expect(
      page.getByRole('main').getByRole('textbox').first(),
    ).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');

    expect(problems).toEqual([]);
  });
});
