import type { Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, test } from './fixtures';
import { type Idiom, open } from './helpers';

test.describe('jyutping ladder', () => {
  // The narrowest phone the site is made for
  test.use({ viewport: { width: 320, height: 640 } });

  // One phrase whose syllables make one ladder of 3 steps, 貓 maau1 to 狗 gau2,
  // and readings made up to go with it. Each pick takes the first it can, so
  // the ladder goes from 貓, and the next back from 狗.
  const serveLadder = async (page: Page) => {
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await page.route('**/api/idioms.json', async (route) => {
      const response = await route.fetch();
      const [summary] = (await response.json()) as Idiom[];
      const phrase = { text: '貓交搞狗', jyutping: 'maau1 gaau1 gaau2 gau2' };
      await route.fulfill({
        response,
        json: [
          {
            ...summary,
            term: phrase.text,
            termJyutping: phrase.jyutping,
            answer: phrase.text,
            answerJyutping: phrase.jyutping,
          },
        ],
      });
    });
    await page.route('**/api/accepted-readings.json', (route) =>
      route.fulfill({
        json: {
          貓: ['maau1'],
          交: ['gaau1'],
          搞: ['gaau2'],
          狗: ['gau2'],
          九: ['gau2'],
          天: ['tin1'],
          // Two readings one tone from gaau1
          㐂: ['gaau2', 'gaau3'],
        },
      }),
    );
  };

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

  test('should play a ladder to the end, then the next', async ({
    page,
    problems,
  }) => {
    await serveLadder(page);
    await open(page, addresses.jyutpingLadder.path);

    await expect(getRows(page)).toHaveText([
      /貓\s*maau1\s*起點/,
      '下一步',
      /狗\s*gau2\s*終點・最少 3 步/,
    ]);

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

    // 九 reads gau2, as 狗 does
    await add(page, '九');
    await expect(page.getByText('最少步數！')).toBeVisible();
    await expect(
      page.getByRole('list', { name: '最短路線' }).getByRole('listitem'),
    ).toHaveText(['貓 maau1', '交 gaau1', '搞 gaau2', '狗 gau2']);
    await expect(
      page.getByRole('link', { name: /讀音有錯？話我哋知/ }),
    ).toHaveAttribute('href', /template=jyutping_error.md/);
    expect(await getOverflows(page)).toEqual([]);

    await page.getByRole('button', { name: '下一條' }).click();
    await expect(getRows(page)).toHaveText([
      /狗\s*gau2\s*起點/,
      '下一步',
      /貓\s*maau1\s*終點・最少 3 步/,
    ]);

    expect(problems).toEqual([]);
  });

  test('should keep the records after a reload, without problems', async ({
    page,
    problems,
  }) => {
    await serveLadder(page);
    await open(page, addresses.jyutpingLadder.path);
    const records = page.getByText(/^完成/);
    await expect(getField(page)).toBeVisible();
    await expect(records).toHaveCount(0);

    for (const character of ['交', '搞', '九']) {
      await add(page, character);
    }
    await expect(records).toHaveText('完成 1 條・最少步數 1 條');

    await page.reload();
    await expect(getField(page)).toBeVisible();
    await expect(records).toHaveText('完成 1 條・最少步數 1 條');

    expect(problems).toEqual([]);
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

    await page.getByRole('button', { name: '睇答案' }).click();
    await expect(page.getByText('答案', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('list', { name: '最短路線' }).getByRole('listitem'),
    ).toHaveText(['交 gaau1', '搞 gaau2', '狗 gau2']);
    await expect(page.getByRole('button', { name: '提示' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '睇答案' })).toHaveCount(0);
    // Nothing is counted
    await expect(page.getByText(/^完成/)).toHaveCount(0);
    expect(await getOverflows(page)).toEqual([]);

    await page.getByRole('button', { name: '下一條' }).click();
    await expect(getField(page)).toBeVisible();

    expect(problems).toEqual([]);
  });

  test('should say so when the readings fail to load, and load them on 再試', async ({
    page,
  }) => {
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
