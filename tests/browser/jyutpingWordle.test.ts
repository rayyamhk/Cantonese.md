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
    await page.route('**/api/accepted-readings.json', (route) =>
      route.fulfill({
        json: {
          薑: ['goeng1'],
          姜: ['goeng1'],
          香: ['hoeng1'],
          響: ['hoeng2'],
          向: ['hoeng3'],
          餐: ['caan1'],
          產: ['caan2'],
          殘: ['caan4'],
          親: ['can1'],
          山: ['saan1'],
          風: ['fung1'],
        },
      }),
    );
  };

  const getOverflows = (page: Page) =>
    page.getByRole('main').evaluate((main) =>
      [main, ...main.querySelectorAll('*')]
        .filter((part) => !part.matches('.sr-only'))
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
});
