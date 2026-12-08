// What a reader does, with what they have: a mouse and a keyboard, or a touch screen

import fs from 'node:fs';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import matter from 'gray-matter';
import { addresses } from '@/lib/addresses';
import { expect, test, waitForReact } from './fixtures';

type Idiom = {
  term: string;
  termJyutping: string;
  answer: string;
  answerJyutping: string;
  content: string;
};

const directory = 'src/contents/idioms';

const idioms = fs
  .readdirSync(directory)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const { data, content } = matter.read(path.join(directory, file));
    return { ...data, content } as Idiom;
  });

const [idiom] = idioms as [Idiom, ...Idiom[]];

const listPath = addresses.list('idioms').path;

const getEntryPath = (term: string) =>
  addresses.entry({ contentType: 'idioms', fileName: term }).path;

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await waitForReact(page);
};

// Keyframe animations, and transitions of position or size. Buttons fade their
// colours too, which reduce motion allows.
const countMovements = (locator: Locator) =>
  locator.evaluate(
    (element) =>
      element
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            !(animation instanceof CSSTransition) ||
            /^(transform|translate|scale|rotate|width|height|top|left)$/.test(
              animation.transitionProperty,
            ),
        ).length,
  );

const expectEntryPage = async (page: Page, term: string) => {
  await expect(page).toHaveURL(getEntryPath(term));
  await expect(
    page.getByRole('heading', { level: 1, name: term }),
  ).toBeVisible();
};

const getCards = (page: Page) =>
  page.getByRole('button', { name: /^歇後語咭片/ });

const getTerms = (page: Page) =>
  getCards(page).evaluateAll((cards) =>
    cards.map((card) => card.ariaLabel!.replace('歇後語咭片: ', '')),
  );

const getPrevious = (page: Page) =>
  page.getByRole('button', { name: '去上一頁' });

const getNext = (page: Page) => page.getByRole('button', { name: '去下一頁' });

const expectOtherTerms = async (page: Page, terms: string[]) => {
  const areOthers = async () => {
    const newTerms = await getTerms(page);
    return (
      newTerms.length > 0 && !newTerms.some((term) => terms.includes(term))
    );
  };

  await expect.poll(areOthers).toBe(true);
};

const goToLastPage = async (page: Page, isMobile: boolean) => {
  if (isMobile) {
    await page.getByRole('combobox', { name: '選擇頁數' }).click();
    await page.getByRole('option').last().click();
  } else {
    await page.getByRole('button', { name: /^\d+$/ }).last().click();
  }

  await expect(page).toHaveURL(/page=/);
  return Number(new URL(page.url()).searchParams.get('page'));
};

// Playwright itself refuses to press a disabled button, whatever CSS does
const isPressable = (button: Locator) =>
  button.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { x, y, width, height } = element.getBoundingClientRect();
    const top = document.elementFromPoint(x + width / 2, y + height / 2);
    return element.contains(top);
  });

test.describe('search', () => {
  const getSearchBox = (page: Page) =>
    page.getByRole('combobox', { name: '搜尋 Cantonese.md' });

  const searchAndOpen = async (page: Page) => {
    await getSearchBox(page).fill(idiom.termJyutping.replace(/\d/g, ''));
    await page
      .getByRole('option', { name: `${idiom.term} ${idiom.answer}` })
      .click();
    await expectEntryPage(page, idiom.term);
  };

  test('should open by button and find an entry by Jyutping without tones', async ({
    page,
  }) => {
    await open(page, addresses.home.path);
    await page.getByRole('button', { name: /^開啟搜尋/ }).click();
    await searchAndOpen(page);
  });

  // Windows and Linux have Control, and a Mac has Meta
  ['Control+k', 'Meta+k'].forEach((shortcut) => {
    test(`should open with ${shortcut}`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'a phone has no keyboard');

      await open(page, addresses.home.path);
      await page.keyboard.press(shortcut);
      await expect(getSearchBox(page)).toBeFocused();
      await searchAndOpen(page);
    });
  });
});

test.describe('list', () => {
  test('should keep page 2 when reloaded, and leave the list with Back', async ({
    page,
  }) => {
    await open(page, addresses.home.path);
    await open(page, listPath);
    const terms = await getTerms(page);

    await getNext(page).click();
    await expect(page).toHaveURL(`${listPath}?page=2`);
    await expectOtherTerms(page, terms);
    const page2Terms = await getTerms(page);

    await page.reload();
    await expect.poll(() => getTerms(page)).toEqual(page2Terms);

    await page.goBack();
    await expect(page).toHaveURL(addresses.home.path);
  });

  test('should show the entries of another order from page 1', async ({
    page,
  }) => {
    await open(page, `${listPath}?page=2`);
    await page.getByRole('combobox', { name: '排序' }).click();
    await page.getByRole('option', { name: '粵拼 (A-Z)' }).click();
    await expect(page).toHaveURL(`${listPath}?sort=jyutping-asc`);

    const getJyutping = (term: string) =>
      idioms.find((other) => other.term === term)?.termJyutping;
    const sorted = idioms.map(({ termJyutping }) => termJyutping).sort();

    await expect(async () => {
      const terms = await getTerms(page);
      expect(terms).not.toEqual([]);
      expect(terms.map(getJyutping)).toEqual(sorted.slice(0, terms.length));
    }).toPass({ timeout: 5000 });
  });

  test('should show the rest of the entries on the last page', async ({
    page,
    isMobile,
  }) => {
    await open(page, listPath);
    const terms = await getTerms(page);
    const lastPage = await goToLastPage(page, isMobile);
    await expectOtherTerms(page, terms);

    const rest = idioms.length - terms.length * (lastPage - 1);
    expect(await getTerms(page)).toHaveLength(rest);
  });

  test('should only let readers press previous and next where there is a page', async ({
    page,
    isMobile,
  }) => {
    const expectPressable = (expected: { previous: boolean; next: boolean }) =>
      expect
        .poll(async () => ({
          previous: await isPressable(getPrevious(page)),
          next: await isPressable(getNext(page)),
        }))
        .toEqual(expected);

    await open(page, listPath);
    await expectPressable({ previous: false, next: true });

    await getNext(page).click();
    await expectPressable({ previous: true, next: true });

    await goToLastPage(page, isMobile);
    await expectPressable({ previous: true, next: false });

    await getPrevious(page).click();
    await expectPressable({ previous: true, next: true });
  });
});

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
    getCards(page)
      .first()
      .evaluate((card) => card.getBoundingClientRect().top + window.scrollY);

  test('should be in view at #guess', async ({ page }) => {
    await open(page, `${listPath}#guess`);
    await expect(
      page.getByRole('heading', { level: 2, name: '估一估' }),
    ).toBeInViewport();
  });

  test('should play a round without moving the cards below, and start another', async ({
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
      await expect(
        game.locator('span', { hasText: /^估中咗！$/ }),
      ).toBeVisible();
      await expect(game.getByRole('status')).toHaveText('估中咗！');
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
      '你估中咗 10/10 題。歇後語大師！新紀錄！',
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

  test('should play a round by keyboard alone', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await open(page, listPath);
    const game = getGame(page);
    const paper = game.locator('[data-slot=card]');
    const options = game.getByRole('group', { name: '答案選項' });
    await expect(options.getByRole('button')).toHaveCount(4);

    // Into the game from the subtitle above it
    await game.getByText('歇後語上半句係謎面，揀出啱嘅下半句！').click();
    await page.keyboard.press('Tab');
    await expect(options.getByRole('button').first()).toBeFocused();

    for (let question = 1; question <= 10; question++) {
      await expect(game.getByText(`第 ${question}/10 題`)).toBeVisible();
      await page.keyboard.press(`${(question % 4) + 1}`);
      await expect(paper).toBeFocused();
      await expect(paper.getByRole('link', { name: '深入瞭解' })).toBeVisible();
      await page.keyboard.press('Enter');
    }

    await expect(paper).toBeFocused();
    await expect(paper).toContainText('你估中咗');
    await page.keyboard.press('Tab');
    await expect(game.getByRole('button', { name: '再玩一次' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(game.getByText('第 1/10 題')).toBeVisible();
    await expect(paper).toBeFocused();
    await expect(paper).toContainText('── ？');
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
    await expect(getGame(page).getByText('最高分：10/10')).toBeVisible();
    // The page's HTML has no best score, so React must not complain when it adds one
    expect(problems).toEqual([]);
  });

  test('should lead from an answer to its entry', async ({ page }) => {
    await open(page, listPath);
    const game = getGame(page);
    const term = (await game.getByRole('heading', { level: 3 }).textContent())!;

    await game
      .getByRole('group', { name: '答案選項' })
      .getByRole('button')
      .first()
      .click();
    await game.getByRole('link', { name: '深入瞭解' }).click();

    await expectEntryPage(page, term);
  });
});

test.describe('jyutping practice', () => {
  const practicePath = addresses.jyutpingPractice.path;

  // Every phrase has one reading, so the reading of what shows is known
  const readings = new Map(
    idioms.flatMap(({ term, termJyutping, answer, answerJyutping }) => [
      [term, termJyutping],
      [answer, answerJyutping],
    ]),
  );

  // The card and what holds it, which keep one size
  const getBoard = (page: Page) =>
    page.getByRole('main').locator('[data-slot=card]').locator('..');

  // Within the board, since the page may have other headings
  const getPhrase = async (page: Page) =>
    (await getBoard(page).getByRole('heading', { level: 2 }).textContent())!;

  // The field under a character, the first one unless asked
  const getField = (page: Page, index = 0) =>
    getBoard(page).getByRole('textbox').nth(index);

  const getBoardHeight = (page: Page) =>
    getBoard(page).evaluate((board) => board.getBoundingClientRect().height);

  // What is cut off or pushed out sideways once nothing moves, which nothing
  // may be, even on the narrowest phone. A shake moves a syllable sideways for
  // a moment. The phrase's row scrolls sideways to the character typed, and
  // its heading is read out but not shown.
  const getOverflows = (page: Page) =>
    getBoard(page).evaluate(async (board) => {
      // An animation cut short, such as a fade that restarts, has moved too
      await Promise.all(
        board
          .getAnimations({ subtree: true })
          .map(({ finished }) => finished.catch(() => undefined)),
      );
      return [board, ...board.querySelectorAll(':not(h2)')]
        .filter(
          (part) =>
            part.scrollHeight > part.clientHeight + 1 ||
            (part.scrollWidth > part.clientWidth + 1 &&
              part.getAttribute('role') !== 'group'),
        )
        .map((part) => part.outerHTML.slice(0, 200));
    });

  // What of the end screen the confetti covers, which none of it may be. The
  // confetti lets the mouse through, so it is caught for a moment to find out.
  const getUnderConfetti = (page: Page) =>
    getBoard(page).evaluate((board) => {
      const confetti = board.querySelector<HTMLElement>('[data-confetti]')!;
      confetti.style.pointerEvents = 'auto';
      const covered = [
        ...board.querySelectorAll('p, button, [data-slot=badge], span'),
      ]
        .filter((part) => part.closest('[data-confetti]') === null)
        .filter((part) => {
          const box = part.getBoundingClientRect();
          const top = document.elementFromPoint(
            box.x + box.width / 2,
            box.y + box.height / 2,
          );
          return !part.contains(top);
        })
        .map((part) => part.textContent);
      confetti.style.pointerEvents = '';
      return covered;
    });

  // Only the phrases the game asks about with as many syllables as wanted: an
  // idiom with one becomes an idiom of that phrase alone, which the game asks
  // about once
  const servePhrases = (page: Page, isWanted: (length: number) => boolean) =>
    page.route('**/api/idioms.json', async (route) => {
      const response = await route.fetch();
      const summaries: Idiom[] = await response.json();
      const isServed = (text: string, jyutping: string) =>
        /^\p{Script=Han}+$/u.test(text) && isWanted(jyutping.split(' ').length);
      const served = summaries.flatMap((summary) =>
        [
          [summary.term, summary.termJyutping],
          [summary.answer, summary.answerJyutping],
        ]
          .filter(([text, jyutping]) => isServed(text!, jyutping!))
          .map(([text, jyutping]) => ({
            ...summary,
            term: text,
            termJyutping: jyutping,
            answer: text,
            answerJyutping: jyutping,
          })),
      );
      expect(served.length).toBeGreaterThan(0);
      await route.fulfill({ response, json: served });
    });

  // The longest phrases the game asks about
  const serveLongestPhrases = (page: Page) =>
    servePhrases(page, (length) => length >= 7);

  // The phrase, a row of characters that scrolls sideways
  const getRow = (page: Page) => getBoard(page).getByRole('group');

  // How far a character is from the middle of the row, in pixels
  const getOffCentre = (page: Page, index: number) =>
    getRow(page).evaluate((row, index) => {
      const middle = ({ x, width }: DOMRect) => x + width / 2;
      return Math.abs(
        middle(row.children[index]!.getBoundingClientRect()) -
          middle(row.getBoundingClientRect()),
      );
    }, index);

  const expectCentred = (page: Page, index: number) =>
    expect.poll(() => getOffCentre(page, index)).toBeLessThan(1);

  // The edges of the row that fade, and how the mask fades them
  const getFades = (page: Page) =>
    getRow(page).evaluate((row) => ({
      start: row.hasAttribute('data-fade-start'),
      end: row.hasAttribute('data-fade-end'),
      isMasked: getComputedStyle(row).maskImage.includes('rgba(0, 0, 0, 0)'),
    }));

  const typeAnswer = async (page: Page, isRight: boolean) => {
    const reading = readings.get(await getPhrase(page))!;
    // A wrong tone on every syllable shows the most under the phrase
    const typed = isRight
      ? reading
      : reading.replace(/\d/g, (tone) => (tone === '1' ? '2' : '1'));
    // Pasted, which fills the fields from the first
    await getField(page).fill(typed);
    await page.getByRole('button', { name: '提交' }).click();
  };

  test('should be linked from the header, after 歇後語', async ({
    page,
    isMobile,
  }) => {
    await open(page, addresses.home.path);
    if (isMobile) {
      await page
        .getByRole('banner')
        .getByRole('button', { name: '開啟選單' })
        .click();
    }
    const nav = page.getByRole(isMobile ? 'dialog' : 'banner');
    const link = nav.getByRole('link', { name: '粵拼練習' });
    // Across the header on a wide screen, and down the menu on a phone
    const placeOf = async (item: Locator) => {
      const box = (await item.boundingBox())!;
      return isMobile ? box.y : box.x;
    };
    const before = isMobile
      ? nav.getByRole('link', { name: '歇後語' })
      : nav.getByRole('button', { name: '粵語文化' });
    const after = nav.getByRole('link', { name: '關於我哋' });

    expect(await placeOf(before)).toBeLessThan(await placeOf(link));
    expect(await placeOf(link)).toBeLessThan(await placeOf(after));

    await link.click();
    await expect(page).toHaveURL(practicePath);
    await expect(
      page.getByRole('heading', { level: 1, name: '粵拼練習' }),
    ).toBeVisible();
  });

  test('should play a round without changing size, and start another', async ({
    page,
  }) => {
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const height = await getBoardHeight(page);
    const heights = new Set<number>();
    const phrases = new Set<string>();

    for (let question = 1; question <= 10; question++) {
      await expect(page.getByText(`第 ${question}/10 題`)).toBeVisible();
      phrases.add(await getPhrase(page));

      await typeAnswer(page, true);
      await expect(getBoard(page).getByText('答啱！')).toBeVisible();
      expect(await getOverflows(page)).toEqual([]);
      heights.add(await getBoardHeight(page));

      await page
        .getByRole('button', { name: question < 10 ? '下一題' : '睇結果' })
        .click();
    }

    await expect(page.getByText('10/10', { exact: true })).toBeVisible();
    await expect(getBoard(page).getByText('粵拼大師！')).toBeVisible();
    // The first round of a new browser is always a new best score
    await expect(getBoard(page).getByText('新紀錄！')).toBeVisible();
    const confetti = getBoard(page).locator('[data-confetti]');
    await expect(confetti).toBeVisible();
    expect(await countMovements(confetti)).toBeGreaterThan(0);
    expect(await getUnderConfetti(page)).toEqual([]);
    heights.add(await getBoardHeight(page));

    expect(phrases.size).toBe(10);
    expect([...heights]).toEqual([height]);

    await page.getByRole('button', { name: '再玩一次' }).click();
    await expect(page.getByText('第 1/10 題')).toBeVisible();
    await expect(getField(page)).toBeVisible();
  });

  test('should play a round by keyboard alone', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();

    // Into the game from the heading above it
    await page.getByRole('heading', { level: 1, name: '粵拼練習' }).click();
    await page.keyboard.press('Tab');
    await expect(getField(page)).toBeFocused();

    for (let question = 1; question <= 10; question++) {
      await expect(page.getByText(`第 ${question}/10 題`)).toBeVisible();
      await page.keyboard.type(readings.get(await getPhrase(page))!);
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('button', { name: question < 10 ? '下一題' : '睇結果' }),
      ).toBeFocused();
      await page.keyboard.press('Enter');
    }

    await expect(getBoard(page).getByText('粵拼大師！')).toBeVisible();
    await expect(page.getByRole('button', { name: '再玩一次' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.getByText('第 1/10 題')).toBeVisible();
    await expect(getField(page)).toBeFocused();
  });

  test('should keep the text in the fields big enough that a phone does not zoom in', async ({
    page,
  }) => {
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();

    const sizes = await getBoard(page)
      .getByRole('textbox')
      .evaluateAll((fields) =>
        fields.map((field) => parseFloat(getComputedStyle(field).fontSize)),
      );
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
  });

  test('should fit the longest syllables in a field', async ({ page }) => {
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const syllables = new Set(
      [...readings.values()].flatMap((reading) => reading.split(' ')),
    );
    const longest = Math.max(...[...syllables].map(({ length }) => length));

    for (const syllable of syllables) {
      if (syllable.length === longest) {
        // Typed in the last field, which keeps the focus
        const field = getBoard(page).getByRole('textbox').last();
        await field.fill(syllable);
        await expect(field).toHaveValue(syllable);
        expect(
          await field.evaluate(
            (field) => field.scrollWidth <= field.clientWidth,
          ),
        ).toBe(true);
      }
    }
  });

  test('should explain an answer that is not ready, with nothing moving', async ({
    page,
  }) => {
    await serveLongestPhrases(page);
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const height = await getBoardHeight(page);
    const submitButton = page.getByRole('button', { name: '提交' });
    const place = (await submitButton.boundingBox())!;

    // The longest explanation
    await getField(page).fill('lou');
    await submitButton.click();

    await expect(getBoard(page).getByText(/未有聲調/)).toBeVisible();
    await expect(getField(page)).toBeFocused();
    expect(await getOverflows(page)).toEqual([]);
    expect(await getBoardHeight(page)).toBe(height);
    expect(await submitButton.boundingBox()).toEqual(place);
  });

  test('should put 提交 first, as wide as 睇答案', async ({ page }) => {
    await open(page, practicePath);
    const submitButton = (await page
      .getByRole('button', { name: '提交' })
      .boundingBox())!;
    const reveal = (await page
      .getByRole('button', { name: '睇答案' })
      .boundingBox())!;

    expect(submitButton.x).toBeLessThan(reveal.x);
    expect(submitButton.y).toBe(reveal.y);
    expect(submitButton.width).toBe(reveal.width);
  });

  test('should pop right syllables and shake wrong ones', async ({ page }) => {
    await open(page, practicePath);
    const board = getBoard(page);

    // Which animation each has, even once it has finished
    const getAnimationNames = (result: 'right' | 'wrong') =>
      board
        .locator(`[data-result=${result}]`)
        .evaluateAll((syllables) =>
          syllables.map((syllable) => getComputedStyle(syllable).animationName),
        );

    await typeAnswer(page, true);
    await expect(board.locator('[data-result=right]').first()).toBeVisible();
    expect(new Set(await getAnimationNames('right'))).toEqual(new Set(['pop']));
    await page.getByRole('button', { name: '下一題' }).click();

    await typeAnswer(page, false);
    await expect(board.locator('[data-result=wrong]').first()).toBeVisible();
    expect(new Set(await getAnimationNames('wrong'))).toEqual(
      new Set(['shake']),
    );
  });

  test('should keep still with reduce motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, practicePath);
    const board = getBoard(page);

    // One wrong, then the rest right, for a streak, a full progress bar and
    // confetti. The syllables are still marked.
    for (let question = 1; question <= 10; question++) {
      await typeAnswer(page, question > 1);
      await expect(
        board.locator(`[data-result=${question > 1 ? 'right' : 'wrong'}]`),
      ).not.toHaveCount(0);
      expect(await countMovements(board)).toBe(0);
      await page
        .getByRole('button', { name: question < 10 ? '下一題' : '睇結果' })
        .click();
    }

    await expect(getBoard(page).getByText('好掂！')).toBeVisible();
    await expect(board.locator('[data-confetti]')).toBeHidden();
    expect(await countMovements(board)).toBe(0);
  });

  // The longest phrases, on a window as wide or as narrow as given: wide
  // enough for any of them, or as narrow as phones get, where none fits
  const openLongest = async (page: Page, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await serveLongestPhrases(page);
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    return readings.get(await getPhrase(page))!.split(' ');
  };

  const getScroll = (page: Page) =>
    getRow(page).evaluate((row) => ({
      left: row.scrollLeft,
      end: row.scrollWidth - row.clientWidth,
    }));

  test('should keep a phrase that fits still, in the middle of the row', async ({
    page,
  }) => {
    const syllables = await openLongest(page, 1280);
    const phraseOffCentre = () =>
      getRow(page).evaluate((row) => {
        const { x, width } = row.getBoundingClientRect();
        const left = row.firstElementChild!.getBoundingClientRect().left;
        const right = row.lastElementChild!.getBoundingClientRect().right;
        return Math.abs((left + right) / 2 - (x + width / 2));
      });

    expect(await getScroll(page)).toEqual({ left: 0, end: 0 });
    expect(await phraseOffCentre()).toBeLessThan(1);
    for (let index = 1; index <= syllables.length; index++) {
      await getField(page).fill(syllables.slice(0, index).join(' '));
      expect(await getScroll(page)).toEqual({ left: 0, end: 0 });
      expect(await getFades(page)).toEqual({
        start: false,
        end: false,
        isMasked: false,
      });
    }
  });

  test('should keep a phrase of 4 characters still on most phones', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await servePhrases(page, (length) => length === 4);
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();

    expect(await getScroll(page)).toEqual({ left: 0, end: 0 });
  });

  test('should scroll a phrase too long for the row to the character being typed', async ({
    page,
  }) => {
    const syllables = await openLongest(page, 320);
    const middle = Math.floor(syllables.length / 2);

    // From its start, as far as the row can, then to the middle
    expect((await getScroll(page)).left).toBe(0);
    expect((await getScroll(page)).end).toBeGreaterThan(0);
    await getField(page).fill(`${syllables.slice(0, middle).join(' ')} `);
    await expectCentred(page, middle);

    // Swiped away, and back with the next key
    await getRow(page).evaluate((row) =>
      row.scrollBy({ left: -1000, behavior: 'instant' }),
    );
    expect(await getOffCentre(page, middle)).toBeGreaterThan(10);
    await page.keyboard.press('a');
    await expectCentred(page, middle);

    // To its end, as far as the row can
    await getField(page).fill(syllables.join(' '));
    await expect
      .poll(async () => {
        const { left, end } = await getScroll(page);
        return end - left;
      })
      .toBeLessThan(1);

    // Answered with every tone wrong, back at the first wrong syllable
    await typeAnswer(page, false);
    await expect.poll(async () => (await getScroll(page)).left).toBe(0);

    // A new phrase starts at its start at once
    await getRow(page).evaluate((row) =>
      row.scrollBy({ left: 1000, behavior: 'instant' }),
    );
    await page.getByRole('button', { name: '下一題' }).click();
    await expect(getField(page)).toHaveValue('');
    expect((await getScroll(page)).left).toBe(0);
  });

  test('should fade the row only on the side with more characters', async ({
    page,
  }) => {
    const syllables = await openLongest(page, 320);

    await expect
      .poll(() => getFades(page))
      .toEqual({ start: false, end: true, isMasked: true });

    await getField(page).fill(syllables.join(' '));
    await expect
      .poll(() => getFades(page))
      .toEqual({ start: true, end: false, isMasked: true });
  });

  test('should let a keyboard scroll the row once answered', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await openLongest(page, 320);
    await typeAnswer(page, false);
    await expect(page.getByRole('button', { name: '下一題' })).toBeFocused();

    // Back past the link to report the reading
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(getRow(page)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect
      .poll(async () => (await getScroll(page)).left)
      .toBeGreaterThan(0);
  });

  test('should jump to the character being typed with reduce motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const syllables = await openLongest(page, 320);
    const middle = Math.floor(syllables.length / 2);

    await getField(page).fill(`${syllables.slice(0, middle).join(' ')} `);
    expect(await getOffCentre(page, middle)).toBeLessThan(1);
  });

  test('should keep the streak clear of the top row, on the longest phrases', async ({
    page,
  }) => {
    await serveLongestPhrases(page);
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const streak = page.getByText(/^連中 \d+ 題/);
    const topRow = page.getByText(/^第 \d+\/\d+ 題$/);

    for (let question = 1; question <= 3; question++) {
      await typeAnswer(page, true);
      await expect(getBoard(page).getByText('答啱！')).toBeVisible();
      if (question >= 2) {
        const corner = (await streak.boundingBox())!;
        expect(corner.y + corner.height).toBeLessThanOrEqual(
          (await topRow.boundingBox())!.y,
        );
      }
      await page.getByRole('button', { name: '下一題' }).click();
    }
  });

  test('should show the reference below the board, fitting a phone', async ({
    page,
  }) => {
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    // What holds the tables, under its heading
    const tones = page.getByRole('table', { name: '六個聲調' });
    await expect(tones).toBeVisible();
    const reference = tones.locator('..');
    const heading = reference.getByRole('heading', {
      level: 2,
      name: '粵拼對照表',
    });
    await expect(heading).toBeVisible();
    const board = (await getBoard(page).boundingBox())!;

    // Directly below the board
    expect((await heading.boundingBox())!.y).toBeGreaterThan(
      board.y + board.height,
    );

    // Nothing in it is cut off or pushed out sideways, even on a phone
    expect(
      await reference.evaluate((element) =>
        [element, ...element.querySelectorAll('*')]
          .filter(
            (part) =>
              part.scrollWidth > part.clientWidth + 1 ||
              part.getBoundingClientRect().right >
                document.documentElement.clientWidth,
          )
          .map((part) => part.outerHTML.slice(0, 200)),
      ),
    ).toEqual([]);
  });

  test('should fit the longest phrases, answered wrong', async ({ page }) => {
    await serveLongestPhrases(page);
    // A best score shows in the corner, above the top row
    await page.addInitScript(() =>
      localStorage.setItem('jyutping-best-score', '7'),
    );
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const height = await getBoardHeight(page);
    const bestScore = page.getByText('最高分：7/10');
    const topRow = page.getByText(/^第 \d+\/\d+ 題$/);
    const total = Number(
      (await page.getByText(/^第 1\/\d+ 題$/).textContent())!.match(
        /\/(\d+)/,
      )![1],
    );

    for (let question = 1; question <= total; question++) {
      await typeAnswer(page, false);
      await expect(getBoard(page).getByText('答錯！')).toBeVisible();
      expect(await getOverflows(page)).toEqual([]);
      expect(await getBoardHeight(page)).toBe(height);
      const corner = (await bestScore.boundingBox())!;
      expect(corner.y + corner.height).toBeLessThanOrEqual(
        (await topRow.boundingBox())!.y,
      );
      await page
        .getByRole('button', { name: question < total ? '下一題' : '睇結果' })
        .click();
    }
  });
});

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

test.describe('suggestions', () => {
  test('should be replaced when shuffled, without the current entry', async ({
    page,
  }) => {
    await open(page, getEntryPath(idiom.term));
    const terms = await getTerms(page);

    // Leaves one too few, so that the current entry would certainly be among them
    const others = idioms
      .map(({ term }) => term)
      .filter((term) => term !== idiom.term && !terms.includes(term))
      .slice(1, terms.length);

    await page.route('**/api/idioms.json', async (route) => {
      const response = await route.fetch();
      const entries = (await response.json()) as Idiom[];
      const json = entries.filter(({ term }) =>
        [idiom.term, ...others].includes(term),
      );
      await route.fulfill({ response, json });
    });

    await page.getByRole('button', { name: '換一批' }).click();
    await expect
      .poll(async () => (await getTerms(page)).sort())
      .toEqual(others.sort());
  });
});

test.describe('jyutping', () => {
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
