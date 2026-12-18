import type { Page } from '@playwright/test';
import { dataAddresses } from '@/lib/addresses';
import { expect, test, waitForReact } from './fixtures';
import {
  countMovements,
  getEntryPath,
  idiom,
  idioms,
  listPath,
  open,
} from './helpers';

test.describe('guessing game', () => {
  const getGame = (page: Page) => page.locator('#guess');

  // The paper and the options beside or below it, which keep one size
  const getBoard = (page: Page) =>
    getGame(page).locator('[data-slot=card]').locator('..');

  const getBoardHeight = (page: Page) =>
    getBoard(page).evaluate((board) => board.getBoundingClientRect().height);

  // Nothing may be cut off by the paper or squeezed out of the options
  const fitsInBoard = (page: Page) =>
    getBoard(page).evaluate((board) =>
      [board, ...board.children].every(
        (part) => part.scrollHeight <= part.clientHeight,
      ),
    );

  const getListTop = (page: Page) =>
    page
      .locator('#index')
      .evaluate((list) => list.getBoundingClientRect().top + window.scrollY);

  test('should be in view at #guess', async ({ page }) => {
    await open(page, `${listPath}#guess`);
    await expect(
      page.getByRole('heading', { level: 2, name: '估一估' }),
    ).toBeInViewport();
  });

  test('should hold its place with a placeholder until the idioms arrive', async ({
    page,
  }) => {
    let letThrough = () => {};
    const isAllowed = new Promise<void>((resolve) => (letThrough = resolve));
    await page.route(`**${dataAddresses.idiomSummaries}`, async (route) => {
      await isAllowed;
      await route.continue();
    });
    await open(page, listPath);
    const game = getGame(page);
    const getPlaces = async () => ({
      height: await game.evaluate(
        (element) => element.getBoundingClientRect().height,
      ),
      listTop: await getListTop(page),
    });

    await expect(game.locator('[data-slot=skeleton]').first()).toBeVisible();
    const places = await getPlaces();

    letThrough();

    await expect(
      game.getByRole('group', { name: '答案選項' }).getByRole('button'),
    ).toHaveCount(4);
    await expect(game.locator('[data-slot=skeleton]')).toHaveCount(0);
    expect(await getPlaces()).toEqual(places);
  });

  test("should load the idioms on an idiom's page only once it is near the screen", async ({
    page,
  }) => {
    // Too short a window for the game to be near from the start
    await page.setViewportSize({ width: 320, height: 300 });
    const requests: string[] = [];
    page.on('request', (request) =>
      requests.push(new URL(request.url()).pathname),
    );
    await page.goto(getEntryPath(idiom.term), { waitUntil: 'networkidle' });
    await waitForReact(page);
    expect(requests).not.toContain(dataAddresses.idiomSummaries);

    await getGame(page).scrollIntoViewIfNeeded();

    await expect(
      getGame(page)
        .getByRole('group', { name: '答案選項' })
        .getByRole('button'),
    ).toHaveCount(4);
    expect(requests).toContain(dataAddresses.idiomSummaries);
  });

  test('should play a round without moving the list below, and start another', async ({
    page,
  }) => {
    await open(page, listPath);
    const game = getGame(page);
    const options = game.getByRole('group', { name: '答案選項' });
    await expect(options.getByRole('button')).toHaveCount(4);

    const height = await getBoardHeight(page);
    const listTop = await getListTop(page);
    const heights = new Set<number>();
    const listTops = new Set<number>();
    const terms = new Set<string>();

    for (let question = 1; question <= 10; question++) {
      await expect(game.getByText(`第 ${question}/10 題`)).toBeVisible();
      const term = (await game
        .getByRole('heading', { level: 3 })
        .textContent())!;
      const { answer } = idioms.find((idiom) => idiom.term === term)!;
      terms.add(term);

      await options.getByRole('button', { name: answer, exact: true }).click();
      await expect(game.locator('span', { hasText: /^答啱！$/ })).toBeVisible();
      await expect(game.getByRole('status')).toHaveText('答啱！');
      await expect(
        game.getByText(`── ${answer}`, { exact: true }),
      ).toBeVisible();
      expect(await fitsInBoard(page)).toBe(true);

      const next = game.getByRole('button', {
        name: question < 10 ? '下一題' : '睇結果',
      });
      heights.add(await getBoardHeight(page));
      listTops.add(await getListTop(page));
      await next.click();
    }

    await expect(game.getByText('10/10', { exact: true })).toBeVisible();
    await expect(game.getByText('歇後語大師！', { exact: true })).toBeVisible();
    // The first round of a new browser is always a new best score
    await expect(game.getByRole('status')).toHaveText(
      '你答啱咗 10/10 題。歇後語大師！新紀錄！',
    );
    heights.add(await getBoardHeight(page));
    listTops.add(await getListTop(page));

    expect(terms.size).toBe(10);
    expect([...heights]).toEqual([height]);
    expect([...listTops]).toEqual([listTop]);

    await game.getByRole('button', { name: '再玩一次' }).click();
    await expect(game.getByText('第 1/10 題')).toBeVisible();
    await expect(options.getByRole('button')).toHaveCount(4);
  });

  // Each key and where it moves the focus is tested in GuessingGame.test.tsx
  test('should be reached by Tab, and answered by number', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await open(page, listPath);
    const game = getGame(page);
    const paper = game.locator('[data-slot=card]');
    const options = game.getByRole('group', { name: '答案選項' });
    await expect(options.getByRole('button')).toHaveCount(4);

    // Into the game from the subtitle above it
    await game.getByText('睇住謎面，揀啱個謎底').click();
    await page.keyboard.press('Tab');
    // 錯題庫 beside it is empty, and so disabled
    await expect(game.getByRole('button', { name: '全部題目' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(options.getByRole('button').first()).toBeFocused();

    await page.keyboard.press('2');
    await expect(paper).toBeFocused();
    await expect(paper.getByRole('link', { name: '了解多啲' })).toBeVisible();
  });

  test('should number the options only where there is likely a keyboard', async ({
    page,
    isMobile,
  }) => {
    await open(page, listPath);
    const option = getGame(page)
      .getByRole('group', { name: '答案選項' })
      .getByRole('button')
      .first();

    await expect(option.getByText('1', { exact: true })).toBeVisible({
      visible: !isMobile,
    });
  });

  // Answers the question on show, rightly or not, and returns the option chosen
  const answerQuestion = async (page: Page, isRight: boolean) => {
    const game = getGame(page);
    const term = (await game.getByRole('heading', { level: 3 }).textContent())!;
    const { answer } = idioms.find((idiom) => idiom.term === term)!;
    const options = game.getByRole('group', { name: '答案選項' });
    const option = isRight
      ? options.getByRole('button', { name: answer, exact: true })
      : options.getByRole('button').filter({ hasNotText: answer }).first();
    await option.click();
    return option;
  };

  // What each answer does to the bank is tested in GuessingGame.test.tsx
  for (const width of [null, 320]) {
    test(`should play a mistake from 錯題庫 until it is empty, without moving the list below, ${width ? `${width} pixels wide` : 'as wide as usual'}`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile && width !== null, 'a phone is as narrow already');

      if (width) {
        await page.setViewportSize({ width, height: 800 });
      }
      await open(page, listPath);
      const game = getGame(page);
      const mistakes = game.getByRole('button', { name: /^錯題庫/ });
      const getTerm = () =>
        game.getByRole('heading', { level: 3 }).textContent();
      // Its place on the page, however far that is scrolled, with the list's
      const getPlaces = async () => ({
        board: await getBoard(page).evaluate((board) => {
          const { x, y, width, height } = board.getBoundingClientRect();
          return { x, y: y + window.scrollY, width, height };
        }),
        listTop: await getListTop(page),
      });
      await expect(game.getByRole('heading', { level: 3 })).toBeVisible();
      const places = await getPlaces();
      await expect(mistakes).toBeDisabled();

      const term = await getTerm();
      await answerQuestion(page, false);
      await expect(mistakes).toHaveAccessibleName('錯題庫 1 題');
      await page.reload(); // Kept in the browser
      await mistakes.click();

      for (const line of [
        '答啱！仲差 2 次',
        '答啱！仲差 1 次',
        '答啱！已移出錯題庫',
      ]) {
        await expect(game.getByText('第 1/1 題')).toBeVisible();
        expect(await getTerm()).toBe(term);
        await expect(
          game.getByRole('group', { name: '答案選項' }).getByRole('button'),
        ).toHaveCount(4);

        await answerQuestion(page, true);
        await expect(game.locator('span', { hasText: line })).toBeVisible();
        expect(await fitsInBoard(page)).toBe(true);
        expect(await getPlaces()).toEqual(places);

        await game.getByRole('button', { name: '睇結果' }).click();
        await expect(game.getByText('1/1', { exact: true })).toBeVisible();
        expect(await getPlaces()).toEqual(places);
        if (line !== '答啱！已移出錯題庫') {
          await expect(
            game.getByText('錯題庫仲有 1 題', { exact: true }),
          ).toBeVisible();
          await game.getByRole('button', { name: '再玩一次' }).click();
        }
      }

      await expect(
        game.getByText('錯題庫清晒喇！', { exact: true }),
      ).toBeVisible();
      await expect(mistakes).toBeDisabled();
      await getBoard(page).getByRole('button', { name: '全部題目' }).click();
      await expect(game.getByText('第 1/10 題')).toBeVisible();
      expect(await getPlaces()).toEqual(places);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    });
  }

  const winRound = async (page: Page) => {
    const game = getGame(page);
    for (let question = 1; question <= 10; question++) {
      await answerQuestion(page, true);
      await game
        .getByRole('button', { name: question < 10 ? '下一題' : '睇結果' })
        .click();
    }
    await expect(game.getByText('10/10', { exact: true })).toBeVisible();
  };

  test('should pop a right answer and shake a wrong one', async ({ page }) => {
    await open(page, listPath);
    const game = getGame(page);

    const right = await answerQuestion(page, true);
    expect(await countMovements(right)).toBeGreaterThan(0);
    await game.getByRole('button', { name: '下一題' }).click();

    const wrong = await answerQuestion(page, false);
    expect(await countMovements(wrong)).toBeGreaterThan(0);
  });

  test('should throw confetti for a winning round', async ({ page }) => {
    await open(page, listPath);
    await winRound(page);

    const confetti = getGame(page).locator('[data-confetti]');
    await expect(confetti).toBeVisible();
    expect(await countMovements(confetti)).toBeGreaterThan(0);
  });

  test('should keep still with reduce motion, but still mark the answers', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, listPath);
    const game = getGame(page);

    const right = await answerQuestion(page, true);
    await expect(right).toHaveAttribute('data-result', 'right');
    await game.getByRole('button', { name: '下一題' }).click();
    const wrong = await answerQuestion(page, false);
    await expect(wrong).toHaveAttribute('data-result', 'wrong');
    expect(await countMovements(game)).toBe(0);
    await game.getByRole('button', { name: '下一題' }).click();

    // Eight more questions, all right, for a score that deserves confetti
    for (let question = 3; question <= 10; question++) {
      await answerQuestion(page, true);
      await game
        .getByRole('button', { name: question < 10 ? '下一題' : '睇結果' })
        .click();
    }

    await expect(game.getByText('9/10', { exact: true })).toBeVisible();
    await expect(game.locator('[data-confetti]')).toBeHidden();
    expect(await countMovements(game)).toBe(0);
  });

  test('should remember the best score after a reload, without problems', async ({
    page,
    problems,
  }) => {
    await open(page, listPath);
    await expect(getGame(page).getByText(/最高分/)).toHaveCount(0);

    await winRound(page);
    await expect(
      getGame(page).getByText('新紀錄！', { exact: true }),
    ).toBeVisible();

    await page.reload();
    await waitForReact(page);
    // The end screen alone shows it, and a round as good is not a new one
    await expect(getGame(page).getByText(/最高分/)).toHaveCount(0);
    await winRound(page);
    await expect(getGame(page).getByText('最高分：10/10')).toBeVisible();
    await expect(getGame(page).getByText('新紀錄！')).toHaveCount(0);
    // The page's HTML has no best score, so React must not complain of a saved one
    expect(problems).toEqual([]);
  });
});
