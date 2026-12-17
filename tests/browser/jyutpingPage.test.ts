import type { Page } from '@playwright/test';
import { lessons } from '@/features/jyutpingPractice/lib/warmUp';
import { addresses } from '@/lib/addresses';
import { ASSIST_KEYBOARD_NAME, assistKeysOf } from '@/testing/assistKeys';
import { expect, test } from './fixtures';
import {
  countMovements,
  type Idiom,
  idioms,
  open,
  skipFirstVisits,
} from './helpers';

test.describe('jyutping practice', () => {
  const practicePath = addresses.jyutpingPractice.path;

  // Why a test does not run on the phone as well, where it would do the same
  const ownWidth = 'sets its own width';

  test.beforeEach(async ({ page }) => {
    await skipFirstVisits(page);
  });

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

  // 粵拼對照表: what holds its heading and its boxes
  const getReference = (page: Page) =>
    page
      .getByRole('heading', { level: 2, name: '粵拼對照表' })
      .locator('../..');

  // Without the meaning of an answered phrase, which the board grows for, below
  // all of the rest
  const getBoardHeight = (page: Page) =>
    getBoard(page).evaluate((board) => {
      const meaning = board.querySelector('[data-meaning]');
      return (
        board.getBoundingClientRect().height -
        (meaning?.getBoundingClientRect().height ?? 0)
      );
    });

  // What is cut off or pushed out sideways once nothing moves, which nothing
  // may be, even on the narrowest phone. A shake moves a syllable sideways for
  // a moment. The phrase's row scrolls sideways to the character typed, and
  // its heading is read out but not shown.
  const getOverflows = (page: Page) =>
    getBoard(page).evaluate((board) => {
      // To their end at once, as waiting for them takes most of a round
      board
        .getAnimations({ subtree: true })
        .forEach((animation) => animation.finish());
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

  // What each answer does to the bank is tested in JyutpingPractice.test.tsx
  test('should play a mistake from 錯題庫 until it is empty, without changing size', async ({
    page,
  }) => {
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const mistakes = page.getByRole('button', { name: /^錯題庫/ });
    const moveOn = page.getByRole('button', { name: /^(下一題|睇結果)$/ });
    // Where the board is too, as the switch sits above it
    const getPlace = async () => ({
      ...(await getBoard(page).boundingBox())!,
      height: await getBoardHeight(page),
    });
    const place = await getPlace();
    await expect(mistakes).toBeDisabled();

    const phrase = await getPhrase(page);
    await typeAnswer(page, false);
    await expect(mistakes).toHaveAccessibleName('錯題庫 1 題');
    await page.reload(); // Kept in the browser
    await mistakes.click();

    for (const line of [
      '答啱！仲差 2 次',
      '答啱！仲差 1 次',
      '答啱！已移出錯題庫',
    ]) {
      await expect(page.getByText('第 1/1 題')).toBeVisible();
      expect(await getPhrase(page)).toBe(phrase);
      await expect(getField(page)).toBeFocused();

      await typeAnswer(page, true);
      await expect(getBoard(page).getByText(line)).toBeVisible();
      expect(await getPlace()).toEqual(place);

      await moveOn.click();
      await expect(page.getByText('1/1', { exact: true })).toBeVisible();
      expect(await getPlace()).toEqual(place);
      if (line !== '答啱！已移出錯題庫') {
        await expect(getBoard(page).getByText('錯題庫仲有 1 題')).toBeVisible();
        await page.getByRole('button', { name: '再玩一次' }).click();
      }
    }

    await expect(getBoard(page).getByText('錯題庫清晒喇！')).toBeVisible();
    await expect(mistakes).toBeDisabled();
    await getBoard(page).getByRole('button', { name: '全部題目' }).click();
    await expect(page.getByText('第 1/10 題')).toBeVisible();
    expect(await getPlace()).toEqual(place);
  });

  for (const [isRight, note] of [
    [true, '已移出錯題庫'], // The longest
    [false, '由頭計過'], // Under the most lines
  ] as const) {
    test(`should fit a full 錯題庫 and 「${note}」 on the narrowest phone`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, ownWidth);

      await page.setViewportSize({ width: 320, height: 800 });
      await serveLongestPhrases(page);
      await page.addInitScript(
        (bank) => localStorage.setItem('jyutping-mistakes', bank),
        // Every phrase, one right answer from leaving
        JSON.stringify(
          Object.fromEntries(
            [...readings].map(([text, reading]) => [`${text} ${reading}`, 2]),
          ),
        ),
      );
      await open(page, practicePath);
      await page.getByRole('button', { name: /^錯題庫/ }).click();
      await expect(getField(page)).toBeFocused();

      await typeAnswer(page, isRight);

      const result = getBoard(page).getByText(note);
      await expect(result).toBeVisible();
      expect(await getOverflows(page)).toEqual([]);
      // The note is not broken in the middle
      const lineCount = await result.evaluate((result, note) => {
        const text = [...result.childNodes].find((node) =>
          node.textContent!.includes(note),
        )!;
        const range = document.createRange();
        range.setStart(text, text.textContent!.indexOf(note));
        range.setEnd(text, text.textContent!.length);
        return range.getClientRects().length;
      }, note);
      expect(lineCount).toBe(1);
      // Everything stays inside the card, from top to bottom
      const card = (await getBoard(page)
        .locator('[data-slot=card]')
        .boundingBox())!;
      const top = (await page.getByText(/^第 1\/\d+ 題$/).boundingBox())!;
      const report = (await getBoard(page)
        .getByRole('link', { name: /讀音有錯/ })
        .boundingBox())!;
      expect(top.y).toBeGreaterThan(card.y);
      expect(report.y + report.height).toBeLessThan(card.y + card.height);
    });
  }

  test('should fit the switch with 3 digits on the narrowest phone', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, ownWidth);

    await page.setViewportSize({ width: 320, height: 800 });
    await page.addInitScript(
      (bank) => localStorage.setItem('jyutping-mistakes', bank),
      JSON.stringify(
        Object.fromEntries(
          [...readings].map(([text, reading]) => [`${text} ${reading}`, 0]),
        ),
      ),
    );
    await open(page, practicePath);
    await expect(
      page.getByRole('button', { name: /^錯題庫 \d{3} 題$/ }),
    ).toBeEnabled();

    const { x, width } = (await page
      .getByRole('group', { name: '題目範圍' })
      .boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);
  });

  test('should play a phrase with the assist keyboard on the narrowest phone, without changing size', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, ownWidth);

    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const height = await getBoardHeight(page);

    await page.getByRole('button', { name: '輔助鍵盤' }).click();
    const keyboard = page.getByRole('group', { name: ASSIST_KEYBOARD_NAME });
    await expect(keyboard).toBeVisible();
    await expect(getField(page)).toHaveAttribute('inputmode', 'none');
    const { x, width } = (await keyboard.boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);

    const reading = readings.get(await getPhrase(page))!;
    for (const syllable of reading.split(' ')) {
      for (const name of assistKeysOf(syllable)) {
        await keyboard.getByRole('button', { name, exact: true }).click();
      }
    }
    await expect(getField(page)).toHaveValue(reading.split(' ')[0]!);
    expect(await getOverflows(page)).toEqual([]);
    expect(await getBoardHeight(page)).toBe(height);

    await keyboard.getByRole('button', { name: '提交' }).click();
    await expect(getBoard(page).getByText('答啱！')).toBeVisible();
    await expect(keyboard.getByRole('button', { name: '刪除' })).toBeDisabled();
    expect(await getOverflows(page)).toEqual([]);
    expect(await getBoardHeight(page)).toBe(height);
  });

  // On the phone and on a desktop, which have different gaps between keys
  test('should keep 提交 and ⌫ of the assist keyboard in place on every step', async ({
    page,
  }) => {
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    await page.getByRole('button', { name: '輔助鍵盤' }).click();
    const keyboard = page.getByRole('group', { name: ASSIST_KEYBOARD_NAME });

    // The keyboard's height, and where 提交 and ⌫ are within it
    const measure = async () => {
      const box = (await keyboard.boundingBox())!;
      const tops = await Promise.all(
        ['提交', '刪除'].map(
          async (name) =>
            (await keyboard.getByRole('button', { name }).boundingBox())!.y -
            box.y,
        ),
      );
      return { height: box.height, tops };
    };

    const first = await measure();
    // 聲母 has the most rows, then 韻母, then the one row of codas after yu,
    // then the tones
    for (const [name, step] of [
      ['聲母 j', '韻母'],
      ['韻母 yu', '韻母'],
      ['無韻尾', '聲調'],
      [/^第 4 聲/, '聲母'],
    ] as const) {
      await keyboard.getByRole('button', { name, exact: true }).click();
      await expect(keyboard).toHaveAccessibleName(`粵拼輔助鍵盤：${step}`);
      expect(await measure()).toEqual(first);
    }
  });

  test.describe('the warm-up', () => {
    test.skip(({ isMobile }) => isMobile, ownWidth);

    const surnames = Object.values(lessons)
      .flat()
      .flatMap(({ surnames }) => surnames);

    // Picks the first lessons of each level, or the last, which are all of them
    // between the two
    const picks = [
      { name: 'first', random: 0 },
      { name: 'last', random: 0.999 },
    ];

    const startWarmUp = async (page: Page, random: number) => {
      await page.addInitScript((random) => {
        Math.random = () => random;
      }, random);
      await open(page, practicePath);
      await expect(getField(page)).toBeVisible();
      await page.getByRole('button', { name: '熱身', exact: true }).click();
    };

    // A phone in common use, where the most that a surname shows still fits
    for (const { width, name, random } of [360, 1280].flatMap((width) =>
      picks.map((pick) => ({ width, ...pick })),
    )) {
      test(`should keep its size through the ${name} lessons, ${width} pixels wide`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await startWarmUp(page, random);
        const height = await getBoardHeight(page);
        const heights = new Set<number>();

        for (let question = 1; question <= 10; question++) {
          await expect(page.getByText(`第 ${question}/10 題`)).toBeVisible();
          const phrase = await getPhrase(page);
          const { spelling, syllable } = surnames.find(
            ({ character }) => character === phrase,
          )!;
          heights.add(await getBoardHeight(page));

          // The usual spelling with another tone shows the most explanations
          const tone = syllable.endsWith('1') ? 2 : 1;
          await getField(page).fill(`${spelling.toLowerCase()}${tone}`);
          await page.keyboard.press('Enter');
          await expect(getBoard(page).getByText('答錯！')).toBeVisible();
          expect(await getOverflows(page)).toEqual([]);
          heights.add(await getBoardHeight(page));
          await page.keyboard.press('Enter');
        }

        await expect(getBoard(page).getByText('熱身完成！')).toBeVisible();
        heights.add(await getBoardHeight(page));
        expect([...heights]).toEqual([height]);

        await page.getByRole('button', { name: '開始練習' }).click();
        await expect(page.getByText('第 1/10 題')).toBeVisible();
        await expect(getField(page)).toBeFocused();
      });
    }

    for (const { name, random } of picks) {
      test(`should fit the ${name} lessons on the narrowest phone`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        await startWarmUp(page, random);

        const roundSwitch = page.getByRole('group', { name: '題目範圍' });
        await expect(roundSwitch.getByRole('button')).toHaveCount(3);
        const { x, width, height } = (await roundSwitch.boundingBox())!;
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + width).toBeLessThanOrEqual(320);
        expect(height).toBeLessThan(50); // One line

        for (let question = 1; question <= 10; question++) {
          await expect(page.getByText(`第 ${question}/10 題`)).toBeVisible();
          expect(await getOverflows(page)).toEqual([]);
          await page.getByRole('button', { name: '睇答案' }).click();
          await expect(getBoard(page).getByText('答錯！')).toBeVisible();
          expect(await getOverflows(page)).toEqual([]);
          await page.keyboard.press('Enter');
        }

        const board = (await getBoard(page).boundingBox())!;
        const again = (await page
          .getByRole('button', { name: '再熱身' })
          .boundingBox())!;
        expect(again.y + again.height).toBeLessThan(board.y + board.height);
      });
    }
  });

  // Each key and where it moves the focus is tested in JyutpingPractice.test.tsx
  test('should be reached by Tab, and answered by typing', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard');

    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();

    // Into the game from the heading above it
    await page.getByRole('heading', { level: 1, name: '粵拼練習' }).click();
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: '熱身', exact: true }),
    ).toBeFocused();
    await page.keyboard.press('Tab');
    // 錯題庫 beside it is empty, and so disabled
    await expect(page.getByRole('button', { name: '全部題目' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '聽讀音' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '輔助鍵盤' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(getField(page)).toBeFocused();

    await page.keyboard.type(readings.get(await getPhrase(page))!);
    await page.keyboard.press('Enter');
    await expect(getBoard(page).getByText('答啱！')).toBeVisible();
    await expect(page.getByRole('button', { name: '下一題' })).toBeFocused();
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

  // Phrases whose answers have the longest explanations, on two lines
  const explained = [
    {
      name: 'mistakes',
      text: '一日七廣國關',
      jyutping: 'jat1 jat6 cat1 gwong2 gwok3 gwaan1',
      typed: 'jat2 jat2 cat2 guong2 guok3 guaan1',
      lines: [
        '一、日等：收 p、t、k，通常係 1、3、6 聲。',
        '廣、國等：gw 係一個聲母，寫 w，唔寫 u。',
      ],
    },
    {
      name: 'finals written as others',
      text: '水舉許風中東',
      jyutping: 'seoi2 geoi2 heoi2 fung1 zung1 dung1',
      typed: 'sui2 gui2 hui2 fong1 zong1 dong1',
      lines: [
        '水、舉等：「水」嗰個音寫 eoi，「杯」寫 ui。',
        '風、中等：「風」嗰個音寫 ung，「方」寫 ong。',
      ],
    },
    {
      name: 'other readings',
      text: '上長',
      jyutping: 'soeng6 coeng4',
      typed: 'soeng5 zoeng2',
      lines: [
        '上：都讀得 soeng5，不過呢度讀 soeng6。',
        '長：都讀得 zoeng2，不過呢度讀 coeng4。',
      ],
    },
  ];

  const servePhrase = (
    page: Page,
    text: string,
    jyutping: string,
    more: Partial<Idiom> = {},
  ) =>
    page.route('**/api/idioms.json', async (route) => {
      const response = await route.fetch();
      const [summary]: Idiom[] = await response.json();
      const json = [
        {
          ...summary,
          ...{ term: text, termJyutping: jyutping },
          ...{ answer: text, answerJyutping: jyutping },
          ...more,
        },
      ];
      await route.fulfill({ response, json });
    });

  for (const [width, { name, text, jyutping, typed, lines: texts }] of [
    360, 320,
  ].flatMap((width) => explained.map((each) => [width, each] as const))) {
    test(`should explain ${name} in place of the buttons, ${width} pixels wide`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, ownWidth);

      await page.setViewportSize({ width, height: 800 });
      await servePhrase(page, text, jyutping);
      await open(page, practicePath);
      await expect(getField(page)).toBeVisible();
      const submitButton = page.getByRole('button', { name: '提交' });
      const listen = page.getByRole('button', { name: '聽讀音' });
      const listenBefore = (await listen.boundingBox())!;
      const height = await getBoardHeight(page);

      await getField(page).fill(typed);
      await submitButton.click();

      const lines = texts.map((line) => getBoard(page).getByText(line));
      for (const line of lines) {
        await expect(line).toBeVisible();
      }
      await expect(submitButton).toBeHidden();
      await expect(page.getByRole('button', { name: '睇答案' })).toBeHidden();
      await expect(page.getByRole('button', { name: '睇結果' })).toBeFocused();

      // 聽讀音 stays above the phrase so the reader can still hear the reading
      await expect(listen).toBeVisible();
      const listenAfter = (await listen.boundingBox())!;
      const rowAfter = (await getRow(page).boundingBox())!;
      expect(listenAfter.x).toBe(listenBefore.x);
      expect(listenAfter.y + listenAfter.height).toBeLessThan(rowAfter.y);

      // Within the place of the buttons, still kept for them, so that they
      // push nothing else away
      const buttons = (await page
        .locator('button', { hasText: '提交' })
        .boundingBox())!;
      const [first, last] = await Promise.all(
        lines.map(async (line) => (await line.boundingBox())!),
      );
      expect(first!.y).toBeGreaterThanOrEqual(buttons.y);
      expect(last!.y + last!.height).toBeLessThanOrEqual(
        buttons.y + buttons.height,
      );
      expect(await getBoardHeight(page)).toBe(height);
      expect(await getOverflows(page)).toEqual([]);
    });
  }

  for (const width of [1280, 320]) {
    test(`should show the longest meaning below the rest, ${width} pixels wide`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, ownWidth);

      const { explanation } = idioms.reduce((longest, idiom) =>
        idiom.explanation.length > longest.explanation.length ? idiom : longest,
      );
      const [text, jyutping] = [...readings].find(([text]) =>
        /^\p{Script=Han}{8}$/u.test(text),
      )!;
      await page.setViewportSize({ width, height: 800 });
      await servePhrase(page, text, jyutping, { explanation });
      await open(page, practicePath);
      await expect(getField(page)).toBeVisible();
      await expect(page.getByText(explanation)).toBeHidden();
      const height = await getBoardHeight(page);

      await typeAnswer(page, false);

      const meaning = getBoard(page).getByText(explanation);
      await expect(meaning).toBeVisible();
      expect(await getOverflows(page)).toEqual([]);
      const moveOn = page.getByRole('button', { name: '睇結果' });
      await expect(moveOn).toBeFocused();
      await expect(moveOn).toBeInViewport({ ratio: 1 });
      const moveOnBox = (await moveOn.boundingBox())!;
      const link = getBoard(page).getByRole('link', {
        name: `${text} ── ${text}`,
      });
      const linkBox = (await link.boundingBox())!;
      expect(linkBox.y).toBeGreaterThan(moveOnBox.y + moveOnBox.height);

      // Leaves the round where it is
      const opened = page.waitForEvent('popup');
      await link.click();
      await (await opened).close();
      await expect(meaning).toBeVisible();

      await moveOn.click();
      await expect(meaning).toBeHidden();
      expect(await getBoardHeight(page)).toBe(height);
    });

    test(`should grow to show every explanation, ${width} pixels wide`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, ownWidth);

      await page.setViewportSize({ width, height: 800 });
      await servePhrase(page, '豬入水花', 'zyu1 jap6 seoi2 faa1');
      await open(page, practicePath);
      await expect(getField(page)).toBeVisible();
      const height = await getBoardHeight(page);

      await getField(page).fill('jyu1 yup3 seoy5 fa1');
      await page.getByRole('button', { name: '提交' }).click();

      for (const line of [
        '豬：英文 j 嗰個音，粵拼寫 z。',
        '入：英文 y 嗰個音，粵拼寫 j。',
        '入：英文 sum 嗰個 u，粵拼寫 a。',
        '入：3 係中（試），6 係低（事）。',
        '水：粵拼冇 eoy，寫 eoi。',
        '水：2 升到高（史），5 升到中（市）。',
        '花：後面冇韻尾，一定寫 aa。',
      ]) {
        await expect(getBoard(page).getByText(line)).toBeVisible();
      }
      const moveOn = page.getByRole('button', { name: '睇結果' });
      await expect(moveOn).toBeFocused();
      await expect(moveOn).toBeInViewport({ ratio: 1 });
      expect(await getBoardHeight(page)).toBeGreaterThan(height);
      expect(await getOverflows(page)).toEqual([]);

      // Back to its size for the next
      await moveOn.click();
      await expect(
        page.getByRole('button', { name: '再玩一次' }),
      ).toBeVisible();
      expect(await getBoardHeight(page)).toBe(height);
    });
  }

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

  test('should put 聽讀音 and 輔助鍵盤 above the phrase, centred together', async ({
    page,
  }) => {
    await open(page, practicePath);
    const row = (await getRow(page).boundingBox())!;
    const [listen, assist] = await Promise.all(
      ['聽讀音', '輔助鍵盤'].map(
        async (name) =>
          (await page.getByRole('button', { name }).boundingBox())!,
      ),
    );

    for (const button of [listen!, assist!]) {
      expect(button.y + button.height).toBeLessThan(row.y);
    }
    const middle = (listen!.x + assist!.x + assist!.width) / 2;
    expect(Math.abs(middle - (row.x + row.width / 2))).toBeLessThan(1);
  });

  test('should read the phrase aloud from cdn.cantonese.md, loading nothing until asked', async ({
    page,
    clips,
  }) => {
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const reading = readings.get(await getPhrase(page))!.split(' ');
    expect(clips.requested).toEqual([]);

    await page.getByRole('button', { name: '聽讀音' }).click();

    await expect
      .poll(() => [...new Set(clips.requested)].sort())
      .toEqual([...new Set(reading)].sort());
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
    isMobile,
  }) => {
    test.skip(isMobile, ownWidth);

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
    isMobile,
  }) => {
    test.skip(isMobile, ownWidth);

    await page.setViewportSize({ width: 360, height: 800 });
    await servePhrases(page, (length) => length === 4);
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();

    expect(await getScroll(page)).toEqual({ left: 0, end: 0 });
  });

  test('should scroll a phrase too long for the row to the character being typed', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, ownWidth);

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
    isMobile,
  }) => {
    test.skip(isMobile, ownWidth);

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
    isMobile,
  }) => {
    test.skip(isMobile, ownWidth);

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
    const heading = page.getByRole('heading', { level: 2, name: '粵拼對照表' });
    await expect(heading).toBeVisible();
    const reference = getReference(page);
    await expect(
      reference.getByRole('list', { name: '六個聲調' }),
    ).toBeVisible();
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

  // The tones across the top; below, the initials beside the finals, wider
  // than they. Too narrow for both, the three stack, the tones first.
  test.describe('the reference, by the width of the screen', () => {
    test.skip(({ isMobile }) => isMobile, ownWidth);

    const getBoxes = async (page: Page) => {
      const reference = getReference(page);
      const parts = [
        reference.getByRole('list', { name: '六個聲調' }),
        reference.getByRole('list', { name: '聲母' }),
        reference.getByRole('group', { name: '韻母' }),
      ];
      await expect(parts[2]!).toBeAttached();
      // The box each part sits in, as its parent, all measured from where the
      // page is scrolled now
      return Promise.all(
        parts.map(async (part) => (await part.locator('..').boundingBox())!),
      );
    };

    test('should set the initials beside the finals on a wide screen', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, practicePath);
      const [tones, initials, finals] = await getBoxes(page);

      expect(initials!.y).toBeGreaterThan(tones!.y + tones!.height);
      expect(finals!.y).toBe(initials!.y);
      expect(finals!.x).toBeGreaterThan(initials!.x + initials!.width);
      expect(finals!.width).toBeGreaterThan(initials!.width);
      // The tones span both
      expect(tones!.x).toBe(initials!.x);
      expect(tones!.x + tones!.width).toBeCloseTo(finals!.x + finals!.width, 0);
    });

    for (const width of [900, 320]) {
      test(`should stack the three, ${width} pixels wide`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await open(page, practicePath);
        const [tones, initials, finals] = await getBoxes(page);

        expect(initials!.y).toBeGreaterThan(tones!.y + tones!.height);
        expect(finals!.y).toBeGreaterThan(initials!.y + initials!.height);
        for (const box of [initials!, finals!]) {
          expect(box.x).toBe(tones!.x);
          expect(box.width).toBe(tones!.width);
        }
      });
    }
  });

  test('should play a syllable from 粵拼對照表 on click, loading nothing until asked', async ({
    page,
    clips,
  }) => {
    await open(page, practicePath);
    const reference = getReference(page);
    await expect(
      reference.getByRole('list', { name: '六個聲調' }),
    ).toBeVisible();
    expect(clips.requested).toEqual([]);

    await reference.getByRole('button', { name: '聽「街」gaai1 讀音' }).click();

    await expect.poll(() => clips.requested).toEqual(['gaai1']);

    await reference.getByRole('button', { name: '聽聲調' }).click();

    await expect
      .poll(() => clips.requested.slice(1))
      .toEqual([
        ...['si1', 'si2', 'si3', 'si4', 'si5', 'si6'],
        ...['sik1', 'sek3', 'sik6'],
      ]);
  });

  test('should fit the longest phrases, answered wrong', async ({ page }) => {
    await serveLongestPhrases(page);
    await open(page, practicePath);
    await expect(getField(page)).toBeVisible();
    const height = await getBoardHeight(page);
    const total = Number(
      (await page.getByText(/^第 1\/\d+ 題$/).textContent())!.match(
        /\/(\d+)/,
      )![1],
    );

    for (let question = 1; question <= total; question++) {
      await typeAnswer(page, false);
      await expect(getBoard(page).getByText('答錯！')).toBeVisible();
      expect(await getOverflows(page)).toEqual([]);
      // Taller for more than two explanations, then back to its size
      expect(await getBoardHeight(page)).toBeGreaterThanOrEqual(height);
      await page
        .getByRole('button', { name: question < total ? '下一題' : '睇結果' })
        .click();
      await expect(getBoard(page).getByText('答錯！')).toBeHidden();
      expect(await getBoardHeight(page)).toBe(height);
    }
  });
});

test.describe('the first visit to jyutping practice', () => {
  const practicePath = addresses.jyutpingPractice.path;
  const getDialog = (page: Page) =>
    page.getByRole('dialog', { name: '第一次玩？' });
  const getFirstField = (page: Page) => page.getByRole('textbox').first();

  test('should offer a warm-up once, fitting the screen', async ({
    page,
    problems,
  }) => {
    await open(page, practicePath);
    const dialog = getDialog(page);
    await expect(dialog).toBeVisible();

    const { width, height } = page.viewportSize()!;
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(height);

    await dialog.getByRole('button', { name: '先熱身' }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('button', { name: '熱身', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(getFirstField(page)).toBeFocused();

    // The practice, as on every visit
    await page.reload();
    await expect(getFirstField(page)).toBeVisible();
    await expect(
      page.getByRole('button', { name: '全部題目' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog).toBeHidden();
    expect(problems).toEqual([]);
  });
});
