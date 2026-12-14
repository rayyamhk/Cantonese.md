import type { Locator, Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { countMovements, open, skipFirstVisits } from './helpers';

test.describe('jyutping ladder', () => {
  // The narrowest phone the site is made for
  test.use({ viewport: { width: 320, height: 640 } });

  // Readings made up so that 貓 maau1 is 3 steps from 狗 gau2, and two days that
  // go there and then back. The clock stands still, so each ladder takes 0 秒,
  // while timers still run.
  const serveLadder = async (page: Page) => {
    await skipFirstVisits(page);
    await page.clock.setFixedTime(new Date('2026-12-11T10:00:00+08:00'));
    await page.route('**/api/ladder-schedule.json', (route) =>
      route.fulfill({
        json: {
          '2026-12-11': ['貓 maau1', '狗 gau2'],
          '2026-12-12': ['狗 gau2', '貓 maau1'],
        },
      }),
    );
    await page.route('**/api/accepted-readings.json', (route) =>
      route.fulfill({
        json: {
          貓: ['maau1'],
          交: ['gaau1'],
          搞: ['gaau2'],
          狗: ['gau2'],
          天: ['tin1'],
          // Two readings one tone from gaau1
          㐂: ['gaau2', 'gaau3'],
        },
      }),
    );
  };

  const passMidnight = (page: Page) =>
    page.clock.setFixedTime(new Date('2026-12-12T00:00:00+08:00'));

  // Keeps what the reader shares, from the menu of a phone or the clipboard of
  // a computer, as neither can be opened here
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

  const getField = (page: Page) =>
    page.getByRole('textbox', { name: '下一步嘅字' });

  // The rows of the ladder as they show, the row for the next step included
  const getRows = (page: Page) =>
    page
      .getByRole('list', { name: '字梯' })
      .getByRole('listitem', { includeHidden: true });

  const add = async (page: Page, character: string) => {
    await getField(page).fill(character);
    await getField(page).press('Enter');
  };

  // What is pushed out sideways, which nothing may be on a phone. Text only
  // for screen readers is clipped to a pixel on purpose.
  const getOverflows = (page: Page) =>
    page.getByRole('main').evaluate((main) =>
      [main, ...main.querySelectorAll('*')]
        .filter((part) => !part.matches('.sr-only'))
        .filter((part) => part.scrollWidth > part.clientWidth + 1)
        .filter((part) => getComputedStyle(part).overflowX !== 'visible')
        .map((part) => part.outerHTML.slice(0, 200)),
    );

  test('should play the ladder of the day to the end, then the next day', async ({
    page,
    problems,
  }) => {
    await serveLadder(page);
    // ?date= is for pnpm dev only
    await open(page, `${addresses.jyutpingLadder.path}?date=2026-12-12`);

    await expect(
      page.getByText('第 345 題・2026年12月11日・難度：3 步'),
    ).toBeVisible();
    await expect(getRows(page)).toHaveText([
      /貓\s*maau1\s*起點/,
      '下一步',
      /狗\s*gau2\s*終點・最少 3 步/,
    ]);
    // The route line is for pnpm dev only
    await expect(page.getByText(/^開發模式/)).toHaveCount(0);

    // A character too far is refused, and stays to be changed
    await add(page, '天');
    await expect(getField(page)).toHaveAccessibleDescription(
      '天讀 tin1，同 maau1 唔係只差一樣。',
    );
    await expect(getField(page)).toHaveValue('天');

    // A step, taken back, and taken again
    await add(page, '交');
    await expect(getRows(page).nth(1)).toHaveText(/交\s*gaau1\s*聲母 m → g/);
    await page.getByRole('button', { name: '撤回' }).click();
    await expect(getRows(page)).toHaveCount(3);
    await add(page, '交');

    // Two readings fit, and the reader picks one
    await add(page, '㐂');
    const choice = page.getByRole('group', { name: '你諗緊邊個音？' });
    await expect(choice.getByRole('button')).toHaveText([
      'gaau2（聲調 1 → 2）',
      'gaau3（聲調 1 → 3）',
    ]);
    expect(await getOverflows(page)).toEqual([]);
    await choice.getByRole('button', { name: /gaau2/ }).click();
    await expect(getRows(page).nth(2)).toHaveText(/㐂\s*gaau2\s*聲調 1 → 2/);

    // gaau2 is one part from 狗 gau2, so the game adds it and the ladder ends
    await expect(getRows(page).last()).toHaveText(/狗\s*gau2\s*韻母 aau → au/);
    await expect(page.getByText('成功完成', { exact: true })).toBeVisible();
    await expect(page.getByText('用咗最少步數', { exact: true })).toBeVisible();
    // Done in par steps, so there is no shorter route to show
    await expect(page.getByRole('list', { name: '最短路線' })).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: /讀音有錯？話我哋知/ }),
    ).toHaveAttribute('href', /template=jyutping_error.md/);
    expect(await getOverflows(page)).toEqual([]);
    await expect(page.getByText('下一條題目會喺14:00:00後出現')).toBeVisible();

    await expect(page.getByText('提示次數：0')).toBeVisible();
    await stubSharing(page);
    await page.getByRole('button', { name: '分享成績' }).click();
    expect(await getShared(page)).toBe(
      [
        '粵拼Ladder | Cantonese.md',
        '第 345 題・2026年12月11日',
        '貓 → 狗',
        '🟦🟨🟩',
        '行咗 3 步（最少步數）・⏱️ 0:00・💡 冇用提示',
        '你又要行幾多步？',
        'https://cantonese.md/jyutping/ladder',
      ].join('\n'),
    );

    await passMidnight(page);
    await expect(page.getByText('今日嘅Ladder出咗喇！')).toBeVisible();
    await page.getByRole('button', { name: '展開新一日' }).click();
    await expect(
      page.getByText('第 346 題・2026年12月12日・難度：3 步'),
    ).toBeVisible();
    await expect(getRows(page)).toHaveText([
      /狗\s*gau2\s*起點/,
      '下一步',
      /貓\s*maau1\s*終點・最少 3 步/,
    ]);

    expect(problems).toEqual([]);
  });

  test('should play a ladder with the keyboard alone', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await serveLadder(page);
    await open(page, addresses.jyutpingLadder.path);
    await expect(getRows(page)).toHaveCount(3);
    const status = page.getByRole('status');

    // Tab through the page to the box, as a reader on a keyboard would
    for (let presses = 0; presses < 30; presses++) {
      if (
        await getField(page).evaluate(
          (field) => field === document.activeElement,
        )
      ) {
        break;
      }
      await page.keyboard.press('Tab');
    }
    await expect(getField(page)).toBeFocused();

    // A refusal keeps the focus in the box, to type again
    await page.keyboard.type('天');
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('天讀 tin1，同 maau1 唔係只差一樣。');
    await expect(getField(page)).toBeFocused();
    await page.keyboard.press('Backspace');

    await page.keyboard.type('交');
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('交，gaau1，改咗聲母。');
    await expect(getField(page)).toBeFocused();

    // The first reading takes the focus, Tab goes to the next, and Enter
    // picks it
    await page.keyboard.type('㐂');
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('你諗緊邊個音？gaau2 定 gaau3？');
    await expect(page.getByRole('button', { name: /^gaau2/ })).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('㐂，gaau3，改咗聲調。');
    await expect(getField(page)).toBeFocused();

    // gaau2 is one part from 狗 gau2, so the game adds it and the ladder ends
    await page.keyboard.type('搞');
    await page.keyboard.press('Enter');
    await expect(status).toHaveText(
      '搞，gaau2，改咗聲調。狗，gau2，改咗韻母。成功完成！用咗 4 步，最少 3 步，所需時間 0 秒。',
    );
    // Done in more than par steps, so a shorter route shows
    await expect(
      page.getByRole('list', { name: '最短路線' }).getByRole('listitem'),
    ).toHaveText(['貓 maau1', '交 gaau1', '搞 gaau2', '狗 gau2']);
    await expect(page.getByText('成功完成', { exact: true })).toBeFocused();

    await passMidnight(page);
    const next = page.getByRole('button', { name: '展開新一日' });
    await expect(next).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '分享成績' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('由狗 gau2 行到貓 maau1，最少 3 步。');
    await expect(getRows(page).first()).toHaveText('狗gau2起點');
    await expect(getField(page)).toBeFocused();
  });

  test('should go back to a rung and take up a path tried, fitting a phone', async ({
    page,
    problems,
  }) => {
    await serveLadder(page);
    await open(page, addresses.jyutpingLadder.path);
    await add(page, '交');
    await add(page, '貓');

    await page.getByRole('button', { name: '返去貓 maau1' }).click();
    await expect(getRows(page)).toHaveCount(3);
    await expect(getField(page)).toBeFocused();
    const branch = page.getByRole('button', {
      name: '交 gaau1・2 步',
      exact: true,
    });
    await expect(branch).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    await branch.click();
    await expect(getRows(page)).toHaveCount(5);
    await page.getByRole('button', { name: '返去交 gaau1' }).click();
    await expect(getRows(page).nth(1)).toHaveText(
      /交\s*gaau1\s*聲母 m → g\s*貓 maau1/,
    );
    expect(await getOverflows(page)).toEqual([]);

    expect(problems).toEqual([]);
  });

  test('should show 玩法 on a first visit only, fitting a phone', async ({
    page,
    problems,
  }) => {
    await open(page, addresses.jyutpingLadder.path);
    const dialog = page.getByRole('dialog', { name: '玩法' });
    await expect(dialog).toBeVisible();

    // The demo plays: 膠 joins the ladder, with its initial marked
    const demo = dialog.getByRole('figure', { name: '示範' });
    await expect(demo.locator('li mark').first()).toHaveText('g', {
      timeout: 4000,
    });

    // Within the screen, its own parts scrolling where it is taller
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(640);
    expect(
      await dialog.evaluate((element) =>
        [...element.querySelectorAll('*')]
          .filter((part) => !part.matches('.sr-only'))
          .filter((part) => part.scrollWidth > part.clientWidth + 1)
          .map((part) => part.outerHTML.slice(0, 200)),
      ),
    ).toEqual([]);
    await dialog
      .getByRole('button', { name: '開始玩' })
      .scrollIntoViewIfNeeded();
    await dialog.getByRole('button', { name: '開始玩' }).click();
    await expect(dialog).toBeHidden();

    await page.reload();
    await expect(getField(page)).toBeVisible();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: '點樣玩' }).click();
    await expect(dialog).toBeVisible();

    expect(problems).toEqual([]);
  });

  // The keyframes an element runs, or none
  const getAnimationName = (locator: Locator) =>
    locator.evaluate((element) => getComputedStyle(element).animationName);

  // What the reader sees moving on the board
  const getBoard = (page: Page) =>
    page.locator('[data-slot=card]').filter({ has: getRows(page).first() });

  // Everything on the board that the confetti covers, which should be nothing.
  // A part scrolled away or under the header is not covered by it.
  const getUnderConfetti = (page: Page) =>
    getBoard(page).evaluate((board) => {
      const confetti = board.querySelector<HTMLElement>('[data-confetti]')!;
      confetti.style.pointerEvents = 'auto';
      const covered = [...board.querySelectorAll('p, button, a, li')]
        .filter((part) => !part.matches('.sr-only'))
        .filter((part) => {
          const box = part.getBoundingClientRect();
          const top = document.elementFromPoint(
            box.x + box.width / 2,
            box.y + box.height / 2,
          );
          return top?.closest('[data-confetti]') != null;
        })
        .map((part) => part.textContent);
      confetti.style.pointerEvents = '';
      return covered;
    });

  test('should shake a refusal, slide a step in, and throw confetti on par', async ({
    page,
  }) => {
    await serveLadder(page);
    await open(page, addresses.jyutpingLadder.path);

    await add(page, '天');
    expect(await getAnimationName(getField(page))).toBe('shake');

    await add(page, '交');
    expect(await getAnimationName(getRows(page).nth(1))).toBe('enter');

    await add(page, '搞');
    const confetti = getBoard(page).locator('[data-confetti]');
    await expect(confetti).toBeVisible();
    expect(await countMovements(confetti)).toBeGreaterThan(0);

    // The whole board in view, once the last step has slid in, which lifts it
    // above everything while it moves
    await page.setViewportSize({ width: 320, height: 1200 });
    await getBoard(page).scrollIntoViewIfNeeded();
    await expect.poll(() => countMovements(getRows(page).last())).toBe(0);
    expect(await getUnderConfetti(page)).toEqual([]);
  });

  test('should keep still with reduce motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await serveLadder(page);
    await open(page, addresses.jyutpingLadder.path);

    await add(page, '天');
    await expect(getField(page)).toHaveAttribute('aria-invalid', 'true');
    expect(await getAnimationName(getField(page))).toBe('none');

    await add(page, '交');
    await expect(getRows(page)).toHaveCount(4);
    expect(await getAnimationName(getRows(page).nth(1))).toBe('none');

    await add(page, '搞');
    await expect(page.getByText('用咗最少步數', { exact: true })).toBeVisible();
    await expect(getBoard(page).locator('[data-confetti]')).toBeHidden();
    expect(await countMovements(getBoard(page))).toBe(0);
  });

  test('should give up a ladder with 睇答案, after a hint', async ({
    page,
    problems,
  }) => {
    await serveLadder(page);
    await open(page, addresses.jyutpingLadder.path);
    await add(page, '交');

    await page.getByRole('button', { name: '提示' }).click();
    // Shown, and heard from the status line
    await expect(
      page.getByRole('paragraph').filter({ hasText: '試下改聲調' }),
    ).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('試下改聲調');

    // Asks first, and goes on if the reader did not mean it
    const giveUp = page.getByRole('button', { name: '睇答案' });
    const dialog = page.getByRole('dialog', { name: '真係要睇答案？' });
    const confirm = dialog.getByRole('button', { name: '睇答案' });
    await giveUp.click();
    const confirmBox = (await confirm.boundingBox())!;
    await dialog.getByRole('button', { name: '繼續玩' }).click();
    await expect(dialog).toBeHidden();
    await expect(getRows(page)).toHaveCount(4);

    // A double press, scrolled to where the dialog opens with its own 睇答案
    // under the pointer
    const { y } = (await giveUp.boundingBox())!;
    await page.evaluate((top) => scrollBy(0, top), y - confirmBox.y);
    const { x, y: top, width, height } = (await giveUp.boundingBox())!;
    await page.mouse.move(x + width / 2, top + height / 2);
    await page.mouse.down({ clickCount: 1 });
    await page.mouse.up({ clickCount: 1 });
    await expect(dialog.locator('button:hover')).toHaveText('睇答案');
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await expect(page.getByText('挑戰失敗', { exact: true })).toHaveCount(0);
    await expect(dialog).toBeVisible();

    await confirm.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('挑戰失敗', { exact: true })).toBeVisible();
    await expect(page.getByText('挑戰失敗', { exact: true })).toBeFocused();
    await expect(
      page.getByRole('list', { name: '最短路線' }).getByRole('listitem'),
    ).toHaveText(['交 gaau1', '搞 gaau2', '狗 gau2']);
    await expect(page.getByRole('button', { name: '提示' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '睇答案' })).toHaveCount(0);
    expect(await getOverflows(page)).toEqual([]);

    // Over for the day, on the next visit too
    await page.reload();
    await expect(page.getByText('挑戰失敗', { exact: true })).toBeVisible();
    await expect(getRows(page)).toHaveText([
      /貓\s*maau1\s*起點/,
      /交\s*gaau1\s*聲母 m → g/,
      /狗\s*gau2\s*終點・最少 3 步/,
    ]);
    await expect(page.getByText('下一條題目會喺14:00:00後出現')).toBeVisible();
    await expect(getField(page)).toHaveCount(0);
    expect(await getOverflows(page)).toEqual([]);

    await passMidnight(page);
    await expect(
      page.getByRole('button', { name: '展開新一日' }),
    ).toBeVisible();
    expect(await getOverflows(page)).toEqual([]);

    expect(problems).toEqual([]);
  });

  test('should say so when the readings fail to load, and load them on 再試', async ({
    page,
  }) => {
    await skipFirstVisits(page);
    let isDown = true;
    await page.route('**/api/accepted-readings.json', (route) =>
      isDown ? route.fulfill({ status: 500 }) : route.fallback(),
    );
    await open(page, addresses.jyutpingLadder.path);

    // Not the alert that Next.js keeps for changes of page. It shows once
    // three more tries, a second apart and then two and four, have failed.
    await expect(
      page.getByRole('alert').filter({ hasText: '載入失敗，遲啲再試下。' }),
    ).toBeVisible({ timeout: 15_000 });

    isDown = false;
    await page.getByRole('button', { name: '再試' }).click();
    await expect(getField(page)).toBeVisible();
  });
});
