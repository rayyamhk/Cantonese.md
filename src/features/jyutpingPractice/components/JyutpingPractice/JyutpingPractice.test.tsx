import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { addresses, dataAddresses } from '@/lib/addresses';
import {
  getAssistKeyboard,
  queryAssistKeyboard,
  tapAssistKey,
  tapSyllables,
} from '@/testing/assistKeyboard';
import { assistKeysOf } from '@/testing/assistKeys';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { mockVoice } from '@/testing/mocks/voice';
import { act, render, screen, waitFor, within } from '@/testing/test-utils';
import { JyutpingPractice } from './JyutpingPractice';
import { storageKeys } from './storageKeys';

// 6 idioms give 12 phrases, each with its own text and reading
const numbers = [
  ['一', 'jat1'],
  ['二', 'ji6'],
  ['三', 'saam1'],
  ['四', 'sei3'],
  ['五', 'ng5'],
  ['六', 'luk6'],
] as const;
const summaries = numbers.map(([character, syllable]) =>
  createTestIdiom(`謎面${character}`, {
    term: `謎面${character}`,
    termJyutping: `mai4 min6 ${syllable}`,
    answer: `謎底${character}`,
    answerJyutping: `mai4 dai2 ${syllable}`,
  }),
);
const readings = new Map(
  summaries.flatMap((summary) => [
    [summary.term, summary.termJyutping],
    [summary.answer, summary.answerJyutping],
  ]),
);

// The heading names the phrase, apart from what is typed under it
const findPhrase = async () =>
  (await screen.findByRole('heading', { level: 2 })).textContent!;

// The characters of the phrase, which names them, each with what is under it
const getColumns = () => {
  const name = screen.getByRole('heading', { level: 2 }).textContent!;
  return [...screen.getByRole('group', { name }).children];
};

// A field under each character
const getFields = () => screen.getAllByRole('textbox');
const getField = (index: number) => getFields()[index]!;
const getTyped = () =>
  getFields().map((field) => (field as HTMLInputElement).value);
const getSubmit = () => screen.getByRole('button', { name: '提交' });
const getReveal = () => screen.getByRole('button', { name: '睇答案' });

// How each syllable of an answer turned out, and the right one when it was wrong
const getMarks = () =>
  getColumns().map((column) => ({
    typed: column.querySelector('[data-result]')?.textContent,
    result: column.querySelector('[data-result]')?.getAttribute('data-result'),
    expected: column.querySelector('[data-expected]')?.textContent,
  }));

// Types the reading of the phrase, with its last syllable wrong if asked
const answer = async (isRight: boolean) => {
  const phrase = await findPhrase();
  const reading = readings.get(phrase)!;
  const typed = isRight
    ? reading
    : reading.replace(/\d$/, (tone) => (tone === '1' ? '2' : '1'));
  await user.click(getField(0));
  await user.keyboard(typed);
  await user.click(getSubmit());
  return { phrase, reading, typed };
};

// Replies to each data file on its own, by its address. The readings give 謎
// one it has nowhere, to tell it from a mistake in the tone.
const serveFiles = (replies: {
  idioms: 'loaded' | 'loading';
  readings: 'loaded' | 'loading' | 'failed';
}) => {
  const files: Record<string, { reply: string; data: unknown }> = {
    [dataAddresses.idiomSummaries]: { reply: replies.idioms, data: summaries },
    [dataAddresses.syllables]: {
      reply: replies.readings,
      data: {
        mai4: { shown: '謎', characters: '謎' },
        mai6: { shown: null, characters: '謎' },
      },
    },
  };
  const fetchMock = vi.fn<typeof fetch>().mockImplementation((input) => {
    const { reply, data } = files[String(input)]!;
    if (reply === 'loading') return new Promise<Response>(() => {});
    return Promise.resolve(
      Response.json(data, { status: reply === 'loaded' ? 200 : 500 }),
    );
  });
  globalThis.fetch = fetchMock;
  return () => fetchMock.mock.calls.map(([input]) => String(input));
};

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  localStorage.clear(); // Finished rounds save a best score
  // A reader who has been before, whom the warm-up is not offered to
  localStorage.setItem(storageKeys.warmUpOffered, '1');
  user = userEvent.setup();
  setupFetchMock({ scenario: 'success', summaries });
});

describe('JyutpingPractice', () => {
  it('should show a placeholder until the idioms arrive', () => {
    setupFetchMock({ scenario: 'loading' });
    render(<JyutpingPractice />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('should ask for the reading of a phrase, without giving it away', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();

    expect(readings.has(phrase)).toBe(true);
    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
    expect(screen.queryByText(/mai4/)).not.toBeInTheDocument();
  });

  it('should report a failure and try again', async () => {
    setupFetchMock({ scenario: 'error' });
    render(<JyutpingPractice />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '載入失敗，遲啲再試下。',
    );

    setupFetchMock({ scenario: 'success', summaries });
    await user.click(screen.getByRole('button', { name: '再試' }));

    expect(readings.has(await findPhrase())).toBe(true);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should have a field under each character, named after it', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();

    expect(
      getFields().map((field) => field.getAttribute('aria-label')),
    ).toEqual([...phrase].map((character) => `「${character}」嘅粵拼`));
    expect(getTyped()).toEqual(['', '', '']);
  });

  it('should take Jyutping as typed, without a phone keyboard changing it', async () => {
    render(<JyutpingPractice />);
    await findPhrase();

    for (const field of getFields()) {
      expect(field).toHaveAttribute('autocomplete', 'off');
      expect(field).toHaveAttribute('autocorrect', 'off');
      expect(field).toHaveAttribute('autocapitalize', 'off');
      expect(field).toHaveAttribute('spellcheck', 'false');
    }
  });

  it('should move to the next field once a syllable has a tone, or a space ends it', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(0));

    await user.keyboard('MAI4');
    expect(getTyped()).toEqual(['mai4', '', '']);
    expect(getField(1)).toHaveFocus();

    // A space alone stays
    await user.keyboard(' min');
    expect(getTyped()).toEqual(['mai4', 'min', '']);
    expect(getField(1)).toHaveFocus();

    await user.keyboard(' ');
    expect(getField(2)).toHaveFocus();
  });

  it('should not move on from a tone with no letters before it', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(0));

    await user.keyboard('1234');

    expect(getTyped()).toEqual(['1234', '', '']);
    expect(getField(0)).toHaveFocus();
  });

  it('should go back to the field before with Backspace in an empty one', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(0));
    await user.keyboard('mai4');

    await user.keyboard('{Backspace}');
    expect(getField(0)).toHaveFocus();
    expect(getTyped()).toEqual(['mai4', '', '']);

    await user.keyboard('{Backspace}');
    expect(getTyped()).toEqual(['mai', '', '']);
  });

  it('should move between fields with the arrow keys at their ends', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(0));
    await user.keyboard('mai4');

    await user.keyboard('{ArrowLeft}');
    expect(getField(0)).toHaveFocus();

    // Within the syllable, then past its end
    await user.keyboard('{ArrowLeft}{ArrowRight}');
    expect(getField(0)).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(getField(1)).toHaveFocus();
  });

  it('should fill the fields from the one pasted into', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(1));

    await user.paste('MIN6 jat1 ji6');

    expect(getTyped()).toEqual(['', 'min6', 'jat1']);
    expect(getField(2)).toHaveFocus();
  });

  it('should go to the field of a character tapped', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();

    await user.click(screen.getAllByText([...phrase][2]!)[0]!);

    expect(getField(2)).toHaveFocus();
  });

  it('should point at the character whose field is being typed in', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    const getPointed = () =>
      getColumns().map((column) => column.hasAttribute('data-current'));

    expect(getPointed()).toEqual([true, false, false]);

    await user.click(getField(0));
    await user.keyboard('mai');
    expect(getPointed()).toEqual([true, false, false]);

    await user.keyboard('4');
    expect(getPointed()).toEqual([false, true, false]);

    await user.click(getField(2));
    expect(getPointed()).toEqual([false, false, true]);
  });

  it('should explain, rather than grade, an answer that is not ready', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));
    await user.keyboard('mai4 min');

    expect(getSubmit()).toBeEnabled();
    await user.click(getSubmit());

    const message = `「${[...phrase][1]}」未有聲調，喺尾加 1 至 6`;
    expect(getField(1)).toHaveFocus();
    expect(getField(1)).toBeInvalid();
    expect(getField(1)).toHaveAccessibleDescription(message);
    expect(getField(2)).toBeInvalid();
    expect(getField(0)).toBeValid();
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '下一題' })).toBeDisabled();
  });

  it.each([
    ['', '「X」未打粵拼'],
    ['lou', '「X」未有聲調，喺尾加 1 至 6'],
    ['lou7', '「X」嘅聲調要係 1 至 6'],
    ['jat7', '「X」粵拼冇 7、8、9 聲，寫 1、3、6'],
    ['dddddddd5', '「X」嘅粵拼最多 7 個字母'],
    ['5', '「X」要先打字母，再打聲調'],
    ['lo-u5', '「X」只可以打字母同聲調'],
  ])('should explain what is wrong with %o', async (typed, message) => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));
    if (typed) {
      await user.keyboard(typed);
    }
    await user.click(getSubmit());

    expect(
      screen.getByText(message.replace('X', [...phrase][0]!)),
    ).toBeInTheDocument();
  });

  it('should explain at once what typing more cannot fix', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));

    await user.keyboard('ma');
    expect(getField(0)).toBeValid();

    await user.keyboard('7');
    expect(getField(0)).toBeInvalid();
    expect(getField(0)).toHaveAccessibleDescription(
      `「${[...phrase][0]}」嘅聲調要係 1 至 6`,
    );

    await user.keyboard('{Backspace}4');
    expect(getField(0)).toBeValid();
    expect(getField(0)).not.toHaveAccessibleDescription();
  });

  it('should explain the next problem once one is fixed', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getSubmit());
    expect(getField(0)).toHaveFocus();

    await user.keyboard('mai4');

    expect(getField(0)).toBeValid();
    expect(
      screen.getByText(`「${[...phrase][1]}」未打粵拼`),
    ).toBeInTheDocument();
  });

  it('should mark every syllable of a right answer', async () => {
    render(<JyutpingPractice />);
    const { reading } = await answer(true);

    expect(getMarks()).toEqual(
      reading.split(' ').map((syllable) => ({
        typed: syllable,
        result: 'right',
        expected: undefined,
      })),
    );
    // As shown, apart from the status that reads it out
    expect(
      screen.getByText('答啱！', { ignore: '[role=status]' }),
    ).toBeInTheDocument();
    expect(screen.getByText('答啱 1 題')).toBeInTheDocument();
  });

  it('should mark the wrong syllable of a wrong answer, with the right one', async () => {
    render(<JyutpingPractice />);
    const { reading, typed } = await answer(false);
    const [first, second, third] = reading.split(' ');

    expect(getMarks()).toEqual([
      { typed: first, result: 'right', expected: undefined },
      { typed: second, result: 'right', expected: undefined },
      { typed: typed.split(' ')[2], result: 'wrong', expected: third },
    ]);
    expect(screen.getByText('答錯！')).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
  });

  describe('the meaning of a phrase', () => {
    // The whole idiom, which names the link to its entry
    const getSaying = (phrase: string) => {
      const { term, answer } = summaries.find((summary) =>
        [summary.term, summary.answer].includes(phrase),
      )!;
      return { term, name: `${term} ── ${answer}` };
    };

    const expectMeaningOf = (phrase: string) => {
      const { term, name } = getSaying(phrase);
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', addresses.idiom(term).path);
      // The round goes on in this one
      expect(link).toHaveAttribute('target', '_blank');
      expect(screen.getByText('解釋')).toBeInTheDocument();
      // Read out after the result, not with it
      expect(screen.getByRole('status')).not.toHaveTextContent('解釋');
    };

    it.each([
      ['a right answer', true],
      ['a wrong answer', false],
    ])('should show after %s, and never before', async (_, isRight) => {
      render(<JyutpingPractice />);
      const { name } = getSaying(await findPhrase());
      expect(screen.queryByText(name)).not.toBeInTheDocument();
      expect(screen.queryByText('解釋')).not.toBeInTheDocument();

      const { phrase } = await answer(isRight);
      expectMeaningOf(phrase);

      await user.click(screen.getByRole('button', { name: '下一題' }));
      expect(screen.queryByText('解釋')).not.toBeInTheDocument();
    });

    it('should show once the answer is shown', async () => {
      render(<JyutpingPractice />);
      const phrase = await findPhrase();
      await user.click(getReveal());
      expectMeaningOf(phrase);
    });
  });

  it('should allow one try only', async () => {
    render(<JyutpingPractice />);
    await answer(false);

    // The marks take the place of the fields
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(getSubmit()).toBeDisabled();
    expect(getReveal()).toBeDisabled();
  });

  it('should show the answer to a reader who does not know it, as a wrong one', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const reading = readings.get(phrase)!.split(' ');
    await user.click(getField(0));
    await user.keyboard('mai4');

    await user.click(getReveal());

    expect(getMarks()).toEqual([
      { typed: 'mai4', result: 'right', expected: undefined },
      { typed: '', result: 'wrong', expected: reading[1] },
      { typed: '', result: 'wrong', expected: reading[2] },
    ]);
    expect(screen.getByText('答錯！')).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '下一題' })).toHaveFocus();
  });

  // Which ones show, and for which characters, is tested in answerExplanations.test.ts
  it('should explain the mistakes of a wrong answer', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const reading = readings.get(phrase)!;
    await user.click(getField(0));
    await user.keyboard(reading.replace('mai4', 'mei6'));
    expect(screen.queryByText(/4 最低/)).not.toBeInTheDocument();
    await user.click(getSubmit());

    // No rule explains mei for mai
    expect(
      screen.getByText(`${[...phrase][0]}：4 最低（時），6 高少少（事）。`),
    ).toBeInTheDocument();
  });

  it('should explain what was typed once the answer is shown', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));
    await user.keyboard('mai6');
    await user.click(getReveal());

    expect(
      screen.getByText(`${[...phrase][0]}：4 最低（時），6 高少少（事）。`),
    ).toBeInTheDocument();
  });

  it('should tell another reading of a character from a mistake, still wrong', async () => {
    serveFiles({ idioms: 'loaded', readings: 'loaded' });
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));
    await user.keyboard(readings.get(phrase)!.replace('mai4', 'mai6'));
    await user.click(getSubmit());

    expect(
      await screen.findByText('謎：都讀得 mai6，不過呢度讀 mai4。'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/4 最低/)).not.toBeInTheDocument();
    expect(getMarks()[0]).toEqual({
      typed: 'mai6',
      result: 'wrong',
      expected: 'mai4',
    });
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
  });

  it('should load the readings only once the phrases have arrived', async () => {
    const getLoadingRequests = serveFiles({
      idioms: 'loading',
      readings: 'loaded',
    });
    const { unmount } = render(<JyutpingPractice />);
    await waitFor(() =>
      expect(getLoadingRequests()).toEqual([dataAddresses.idiomSummaries]),
    );
    unmount();

    const getRequests = serveFiles({ idioms: 'loaded', readings: 'loaded' });
    render(<JyutpingPractice />);
    await findPhrase();
    await waitFor(() =>
      expect(getRequests()).toEqual([
        dataAddresses.idiomSummaries,
        dataAddresses.syllables,
      ]),
    );
  });

  it.each(['loading', 'failed'] as const)(
    'should play on and say nothing of the readings while they are %s',
    async (reply) => {
      const getRequests = serveFiles({ idioms: 'loaded', readings: reply });
      render(<JyutpingPractice />);
      const phrase = await findPhrase();
      await waitFor(() =>
        expect(getRequests()).toContain(dataAddresses.syllables),
      );
      await user.click(getField(0));
      await user.keyboard(readings.get(phrase)!.replace('mai4', 'mai6'));
      await user.click(getSubmit());

      expect(
        screen.getByText('謎：4 最低（時），6 高少少（事）。'),
      ).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByText(/載入/)).not.toBeInTheDocument();
    },
  );

  it('should explain an answer again once the readings arrive', async () => {
    serveFiles({ idioms: 'loaded', readings: 'loaded' });
    const serve = globalThis.fetch;
    let sendReadings = () => {};
    const sent = new Promise<void>((resolve) => {
      sendReadings = resolve;
    });
    globalThis.fetch = async (input, init) => {
      if (String(input) === dataAddresses.syllables) await sent;
      return serve(input, init);
    };
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));
    await user.keyboard(readings.get(phrase)!.replace('mai4', 'mai6'));
    await user.click(getSubmit());
    expect(
      screen.getByText('謎：4 最低（時），6 高少少（事）。'),
    ).toBeInTheDocument();

    sendReadings();

    expect(
      await screen.findByText('謎：都讀得 mai6，不過呢度讀 mai4。'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/4 最低/)).not.toBeInTheDocument();
  });

  it('should submit with Enter, rather than show the answer', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(0));

    await user.keyboard('mai4{Enter}');

    expect(getFields()).toHaveLength(3);
    expect(getReveal()).toBeEnabled();
    expect(screen.queryByText('答錯！')).not.toBeInTheDocument();
  });

  it('should report the reading for a syllable not typed', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const [, second, third] = readings.get(phrase)!.split(' ');
    await user.click(getField(0));
    await user.keyboard('mai3');
    await user.click(getReveal());

    const link = screen.getByRole('link', { name: '讀音有錯？話我哋知' });
    const body = new URL(link.getAttribute('href')!).searchParams.get('body')!;

    expect(body).toContain(`正確嘅粵拼：mai3 ${second} ${third}，`);
  });

  it('should offer to report a wrong reading once answered', async () => {
    render(<JyutpingPractice />);
    expect(
      screen.queryByRole('link', { name: '讀音有錯？話我哋知' }),
    ).not.toBeInTheDocument();

    const { phrase, reading, typed } = await answer(false);
    const link = screen.getByRole('link', { name: '讀音有錯？話我哋知' });
    const url = new URL(link.getAttribute('href')!);

    expect(`${url.origin}${url.pathname}`).toBe(
      'https://github.com/rayyamhk/Cantonese.md/issues/new',
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      template: 'jyutping_error.md',
      title: `粵拼錯誤：${phrase}`,
      // What the reader typed is likely what they think is right
      body: `顯示嘅粵拼：${reading}，\n正確嘅粵拼：${typed}，\n出處：粵拼練習。`,
    });
  });

  it('should report the syllables as they were graded', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const reading = readings.get(phrase)!;
    await user.click(getField(0));
    await user.paste(`  ${reading.toUpperCase().replaceAll(' ', '')}`);
    await user.click(getSubmit());

    const link = screen.getByRole('link', { name: '讀音有錯？話我哋知' });
    const body = new URL(link.getAttribute('href')!).searchParams.get('body')!;

    expect(body).toContain(`正確嘅粵拼：${reading}，`);
  });

  it('should move on to another phrase, with nothing typed', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    expect(screen.getByRole('button', { name: '下一題' })).toBeDisabled();
    const { phrase } = await answer(true);

    await user.click(screen.getByRole('button', { name: '下一題' }));

    expect(await findPhrase()).not.toBe(phrase);
    expect(screen.getByText('第 2/10 題')).toBeInTheDocument();
    expect(getTyped()).toEqual(['', '', '']);
  });
});

describe('JyutpingPractice by keyboard and screen reader', () => {
  const getStatus = () => screen.getByRole('status');

  it('should announce a right answer', async () => {
    render(<JyutpingPractice />);
    await answer(true);
    expect(getStatus()).toHaveTextContent(/^答啱！$/);
  });

  it('should announce a wrong answer with each wrong syllable, its right reading and why', async () => {
    // Why the tone that answer(false) types is wrong, for each last syllable
    const explanations: Record<string, string> = {
      jat1: '收 p、t、k，通常係 1、3、6 聲。',
      ji6: '同「事」一樣，係第 6 聲。',
      saam1: '同「詩」一樣，係第 1 聲。',
      sei3: '同「試」一樣，係第 3 聲。',
      ng5: '同「市」一樣，係第 5 聲。',
      luk6: '同「事」一樣，係第 6 聲。',
    };
    render(<JyutpingPractice />);
    const { phrase, reading, typed } = await answer(false);
    const character = [...phrase].at(-1);
    const expected = reading.split(' ').at(-1)!;
    const wrong = typed.split(' ').at(-1);

    expect(getStatus()).toHaveTextContent(
      new RegExp(
        `^答錯！「${character}」係 ${expected}，唔係 ${wrong}。${character}：${explanations[expected]}$`,
      ),
    );
  });

  it('should announce the score at the end of a round, with a new best', async () => {
    render(<JyutpingPractice />);
    await playRound(7);
    expect(getStatus()).toHaveTextContent(
      /^你答啱咗 7\/10 題。唔錯，繼續練！新紀錄！$/,
    );
  });

  it('should announce the score without a new best when it is not one', async () => {
    localStorage.setItem('jyutping-best-score', '9');
    render(<JyutpingPractice />);
    await playRound(8);
    expect(getStatus()).toHaveTextContent(/^你答啱咗 8\/10 題。好掂！$/);
  });

  it('should say how many characters are right after a low score', async () => {
    render(<JyutpingPractice />);
    await playRound(3);

    // 3 in each right phrase, and 2 in each wrong one
    const message = '拼啱咗 23 個字，好開始！';
    expect(
      screen.getByText(message, { selector: ':not([role=status])' }),
    ).toBeInTheDocument();
    expect(getStatus()).toHaveTextContent(`你答啱咗 3/10 題。${message}`);
  });

  it('should announce nothing at the start of a new round', async () => {
    render(<JyutpingPractice />);
    await playRound(3);
    await user.click(screen.getByRole('button', { name: '再玩一次' }));
    await findPhrase();
    expect(getStatus()).toBeEmptyDOMElement();
  });

  it('should name the phrase in a heading, apart from what is typed', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));
    await user.keyboard('mai4 min6');

    expect(
      screen.getByRole('heading', { level: 2, name: phrase }),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: phrase })).toBeInTheDocument();
  });

  it('should announce the reading of each syllable not typed once the answer is shown', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const characters = [...phrase];
    const [first, second, third] = readings.get(phrase)!.split(' ');
    await user.click(getField(0));
    await user.keyboard('mai3');

    await user.click(getReveal());

    expect(getStatus()).toHaveTextContent(
      new RegExp(
        `^答錯！「${characters[0]}」係 ${first}，唔係 mai3。「${characters[1]}」係 ${second}。「${characters[2]}」係 ${third}。${characters[0]}：同「時」一樣，係第 4 聲。$`,
      ),
    );
  });

  it('should mark each syllable with more than a colour', async () => {
    render(<JyutpingPractice />);
    await answer(false);

    expect(
      getColumns().map((column) =>
        column.querySelector('[data-mark]')?.getAttribute('data-mark'),
      ),
    ).toEqual(['right', 'right', 'wrong']);
    expect(
      screen.getByText('答錯！').querySelector('[data-mark=wrong]'),
    ).toBeInTheDocument();
  });

  it('should mark a right answer with more than a colour', async () => {
    render(<JyutpingPractice />);
    await answer(true);

    expect(
      screen
        .getByText('答啱！', { ignore: '[role=status]' })
        .querySelector('[data-mark=right]'),
    ).toBeInTheDocument();
  });

  it('should leave the focus alone while the page loads', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    expect(document.body).toHaveFocus();
  });

  it('should play by keyboard: Enter submits, and Enter again moves on', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getField(0));

    await user.keyboard(`${readings.get(phrase)!}{Enter}`);
    expect(screen.getByRole('button', { name: '下一題' })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(await findPhrase()).not.toBe(phrase);
    expect(screen.getByText('第 2/10 題')).toBeInTheDocument();
    expect(getField(0)).toHaveFocus();
  });

  it('should not submit with Enter before each character has a syllable', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(0));

    await user.keyboard('mai4 min6{Enter}');

    expect(getField(2)).toHaveFocus();
    expect(getField(2)).toHaveAccessibleDescription(/未打粵拼$/);
    expect(screen.getByRole('button', { name: '下一題' })).toBeDisabled();
  });

  it('should read out a problem as it is shown', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.click(getSubmit());

    expect(
      screen.getByText(`「${[...phrase][0]}」未打粵拼`).closest('[aria-live]'),
    ).toHaveAttribute('aria-live', 'polite');
  });

  it('should move the focus to 睇結果 after the last answer, then to 再玩一次', async () => {
    render(<JyutpingPractice />);
    for (let question = 1; question < 10; question++) {
      await answer(true);
      await user.click(screen.getByRole('button', { name: '下一題' }));
    }
    await answer(true);
    expect(screen.getByRole('button', { name: '睇結果' })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: '再玩一次' })).toHaveFocus();
  });

  it('should move the focus to the first field of a new round', async () => {
    render(<JyutpingPractice />);
    await playRound(3);
    await user.click(screen.getByRole('button', { name: '再玩一次' }));
    await findPhrase();
    expect(getField(0)).toHaveFocus();
  });

  it('should move the focus to the first field once it loads after a failure', async () => {
    setupFetchMock({ scenario: 'error' });
    render(<JyutpingPractice />);
    await screen.findByRole('alert');

    setupFetchMock({ scenario: 'success', summaries });
    await user.click(screen.getByRole('button', { name: '再試' }));
    await findPhrase();
    expect(getField(0)).toHaveFocus();
  });

  it('should announce nothing while asking', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getField(0));
    await user.keyboard('mai4');
    expect(getStatus()).toBeEmptyDOMElement();
  });
});

const playRound = async (rightAnswers: number) => {
  for (let question = 1; question <= 10; question++) {
    await answer(question <= rightAnswers);
    await user.click(
      screen.getByRole('button', { name: question < 10 ? '下一題' : '睇結果' }),
    );
  }
};

describe('JyutpingPractice effects', () => {
  const getProgress = () =>
    screen.getByRole('progressbar', { name: '答題進度' });

  const nextPhrase = () =>
    user.click(screen.getByRole('button', { name: '下一題' }));

  it('should count the answered phrases in the progress bar', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    expect(getProgress()).toHaveAttribute('aria-valuenow', '0');
    expect(getProgress()).toHaveAttribute('aria-valuemax', '10');

    await answer(false);
    expect(getProgress()).toHaveAttribute('aria-valuenow', '1');
  });

  it('should count a streak from two right answers in a row', async () => {
    render(<JyutpingPractice />);
    await answer(true);
    expect(screen.queryByText(/連中/)).not.toBeInTheDocument();

    await nextPhrase();
    await answer(true);
    expect(screen.getByText('連中 2 題 🔥')).toBeInTheDocument();

    await nextPhrase();
    await answer(false);
    expect(screen.queryByText(/連中/)).not.toBeInTheDocument();
  });
});

describe('JyutpingPractice at the end of a round', () => {
  const KEY = 'jyutping-best-score';

  it('should show the score and its message, and start a new round', async () => {
    render(<JyutpingPractice />);
    await playRound(7);

    expect(screen.getByText('7/10')).toBeInTheDocument();
    expect(screen.getByText('唔錯，繼續練！')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '再玩一次' }));

    expect(readings.has(await findPhrase())).toBe(true);
    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
  });

  it.each([
    [8, true],
    [10, true],
    [7, false],
  ])('should throw confetti for a score of %i: %s', async (score, isThrown) => {
    render(<JyutpingPractice />);
    await playRound(score);

    expect(document.querySelector('[data-confetti]') !== null).toBe(isThrown);
  });

  it('should save the first round as a new best, under its own key', async () => {
    localStorage.setItem('guess-best-score', '3');
    render(<JyutpingPractice />);
    await findPhrase();
    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();

    await playRound(7);

    // A feat, like a streak
    expect(screen.getByText('新紀錄！')).toHaveClass('text-amber-700');
    expect(screen.getByText('最高分：7/10')).toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBe('7');
    expect(localStorage.getItem('guess-best-score')).toBe('3');
  });

  it('should keep a higher best score', async () => {
    localStorage.setItem(KEY, '9');
    render(<JyutpingPractice />);
    await findPhrase();
    // Shown only once the round is over, beside its score
    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();

    await playRound(7);

    expect(screen.queryByText('新紀錄！')).not.toBeInTheDocument();
    expect(screen.getByText('最高分：9/10')).toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBe('9');
  });

  it('should show no best score in the HTML from the server, which has no storage', () => {
    localStorage.setItem(KEY, '9');
    const html = renderToString(
      <QueryClientProvider client={new QueryClient()}>
        <JyutpingPractice />
      </QueryClientProvider>,
    );

    expect(html).toContain('data-slot="skeleton"');
    expect(html).not.toContain('最高分');
  });
});

describe('JyutpingPractice mistake bank', () => {
  const getKept = () =>
    JSON.parse(localStorage.getItem('jyutping-mistakes')!) as unknown;

  it('should keep a phrase answered wrong, by its text and reading, apart from the other game', async () => {
    localStorage.setItem('guess-mistakes', '{"謎面一":1}');
    render(<JyutpingPractice />);

    const { phrase, reading } = await answer(false);

    expect(getKept()).toEqual({ [`${phrase} ${reading}`]: 0 });
    expect(localStorage.getItem('guess-mistakes')).toBe('{"謎面一":1}');
  });

  it('should keep a phrase whose answer was shown', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();

    await user.click(getReveal());

    expect(getKept()).toEqual({ [`${phrase} ${readings.get(phrase)}`]: 0 });
  });
});

describe('JyutpingPractice rounds of the mistake bank', () => {
  // As kept, by text and reading
  const keep = (counts: Record<string, number>) =>
    localStorage.setItem(
      'jyutping-mistakes',
      JSON.stringify(
        Object.fromEntries(
          Object.entries(counts).map(([phrase, count]) => [
            `${phrase} ${readings.get(phrase)}`,
            count,
          ]),
        ),
      ),
    );

  const getAll = () =>
    within(screen.getByRole('group', { name: '題目範圍' })).getByRole(
      'button',
      { name: '全部題目' },
    );
  const getMistakes = () => screen.getByRole('button', { name: /^錯題庫/ });

  // On to a round of these phrases
  const playMistakes = async (counts: Record<string, number>) => {
    keep(counts);
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getMistakes());
  };

  const moveOn = () =>
    user.click(screen.getByRole('button', { name: /^(下一題|睇結果)$/ }));

  it('should start with every phrase, and show the switch disabled until they load', async () => {
    keep({ 謎面一: 0 });
    render(<JyutpingPractice />);
    expect(getAll()).toBeDisabled();
    expect(getMistakes()).toHaveAccessibleName('錯題庫');

    await findPhrase();

    expect(getAll()).toHaveAttribute('aria-pressed', 'true');
    expect(getMistakes()).toHaveAccessibleName('錯題庫 1 題');
    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
  });

  it('should open the bank with the first mistake, saying nothing new of the answer', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    expect(getMistakes()).toBeDisabled();

    await answer(false);

    expect(getMistakes()).toBeEnabled();
    expect(getMistakes()).toHaveAccessibleName('錯題庫 1 題');
    expect(
      screen.getByText('答錯！', { selector: 'span' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).not.toHaveTextContent('由頭計過');
  });

  it('should ask only the phrases in the bank, from the first field', async () => {
    await playMistakes({ 謎面一: 0, 謎底二: 0 });

    expect(screen.getByText('第 1/2 題')).toBeInTheDocument();
    expect(getMistakes()).toHaveAttribute('aria-pressed', 'true');
    expect(getField(0)).toHaveFocus();
    const first = await findPhrase();
    await answer(true);
    await moveOn();
    expect([first, await findPhrase()].toSorted()).toEqual(
      ['謎面一', '謎底二'].toSorted(),
    );
  });

  it.each([
    [0, true, '答啱！仲差 2 次'],
    [1, true, '答啱！仲差 1 次'],
    [2, true, '答啱！已移出錯題庫'],
    [2, false, '答錯！由頭計過'],
  ])(
    'should say after %i right answers, then one that is right: %s, %s',
    async (count, isRight, line) => {
      await playMistakes({ 謎面一: count });

      await answer(isRight);

      expect(screen.getByText(line, { selector: 'span' })).toBeInTheDocument();
      // Read out with the rest of the result
      const note = line.split('！')[1]!;
      expect(screen.getByRole('status').textContent).toMatch(
        new RegExp(`^${isRight ? '答啱' : '答錯'}！.*${note}$`),
      );
    },
  );

  it('should say how many are left at the end, and play them again', async () => {
    localStorage.setItem('jyutping-best-score', '9');
    await playMistakes({ 謎面一: 0 });
    await answer(true);
    await moveOn();

    expect(screen.getByText('1/1')).toBeInTheDocument();
    expect(
      screen.getByText('錯題庫仲有 1 題', { selector: 'p:not([role])' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();
    expect(document.querySelector('[data-confetti]')).not.toBeInTheDocument();
    const restart = screen.getByRole('button', { name: '再玩一次' });
    expect(restart).toHaveFocus();

    await user.click(restart);

    expect(await findPhrase()).toBe('謎面一');
    expect(screen.getByText('第 1/1 題')).toBeInTheDocument();
    expect(localStorage.getItem('jyutping-best-score')).toBe('9');
  });

  it('should celebrate emptying the bank, then go back to every phrase', async () => {
    await playMistakes({ 謎面一: 2 });
    await answer(true);
    await moveOn();

    expect(
      screen.getByText('錯題庫清晒喇！', { selector: 'p:not([role])' }),
    ).toBeInTheDocument();
    expect(document.querySelector('[data-confetti]')).toBeInTheDocument();
    expect(getMistakes()).toBeDisabled();

    await user.keyboard('{Enter}'); // The button has the focus

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(getAll()).toHaveAttribute('aria-pressed', 'true');
    expect(getField(0)).toHaveFocus();
  });

  it('should drop the round and what is typed when it switches back', async () => {
    await playMistakes({ 謎面一: 0, 謎底二: 0 });
    await user.keyboard('mai4');

    await user.click(getAll());

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(getTyped()).toEqual(['', '', '']);
    expect(getField(0)).toHaveFocus();
  });

  it('should leave out a phrase whose reading was corrected', async () => {
    localStorage.setItem('jyutping-mistakes', '{"謎面一 mai4 min6 jat6":0}');
    render(<JyutpingPractice />);
    await findPhrase();

    expect(getMistakes()).toHaveAccessibleName('錯題庫 0 題');
  });
});

describe('JyutpingPractice read aloud', () => {
  const getListen = () => screen.getByRole('button', { name: '聽讀音' });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should read the phrase aloud, a syllable at a time, while asking', async () => {
    const voice = mockVoice();
    render(<JyutpingPractice />);
    const reading = readings.get(await findPhrase())!.split(' ');

    await user.click(getListen());
    expect(voice.getSaid()).toEqual([reading[0]]);

    voice.end();
    await waitFor(() => expect(voice.getSaid()).toEqual(reading.slice(0, 2)));
    voice.end();
    await waitFor(() => expect(voice.getSaid()).toEqual(reading));
  });

  it('should read the reading, not what is typed, once answered', async () => {
    const voice = mockVoice();
    render(<JyutpingPractice />);
    const { reading } = await answer(false);

    await user.click(getListen());

    expect(getListen()).toBeEnabled();
    expect(voice.getSaid()).toEqual([reading.split(' ')[0]]);
  });

  it('should keep 聽讀音 enabled when explanations replace the action row', async () => {
    const voice = mockVoice();
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const reading = readings.get(phrase)!;
    // Wrong tone on 謎 guarantees an explanation replaces the action row
    const wrong = reading.replace('mai4', 'mai6');
    await user.click(getField(0));
    await user.keyboard(`${wrong}{Enter}`);

    expect(
      screen.getByText('謎：4 最低（時），6 高少少（事）。', {
        ignore: '[role=status]',
      }),
    ).toBeInTheDocument();
    const listen = getListen();
    expect(listen).toBeEnabled();

    await user.click(listen);
    expect(voice.getSaid()).toEqual([reading.split(' ')[0]]);
  });

  it('should start again from the first character when pressed again', async () => {
    const voice = mockVoice();
    render(<JyutpingPractice />);
    const [first, second] = readings.get(await findPhrase())!.split(' ');
    await user.click(getListen());
    voice.end();
    await waitFor(() => expect(voice.getSaid()).toEqual([first, second]));

    await user.click(getListen());

    expect(voice.getSaid()).toEqual([first, second, first]);
  });

  it('should cost nothing: a right answer after listening still scores', async () => {
    mockVoice();
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getListen());

    await answer(true);

    expect(screen.getByText('答啱 1 題')).toBeInTheDocument();
  });

  it('should keep reading once submitted, and stop once moving on', async () => {
    const voice = mockVoice();
    render(<JyutpingPractice />);
    const [first] = readings.get(await findPhrase())!.split(' ');
    await user.click(getListen());

    await answer(true);
    expect(voice.getCutShort()).toEqual([]);

    await user.click(screen.getByRole('button', { name: '下一題' }));
    expect(voice.getCutShort()).toEqual([first]);
  });

  it('should stop once the game is left', async () => {
    const voice = mockVoice();
    const { unmount } = render(<JyutpingPractice />);
    const [first] = readings.get(await findPhrase())!.split(' ');
    await user.click(getListen());

    unmount();

    expect(voice.getCutShort()).toEqual([first]);
  });

  it('should not be on the board once the round is over', async () => {
    render(<JyutpingPractice />);
    for (let question = 1; question <= 10; question++) {
      await answer(true);
      await user.click(
        screen.getByRole('button', {
          name: question < 10 ? '下一題' : '睇結果',
        }),
      );
    }

    expect(
      screen.queryByRole('button', { name: '聽讀音' }),
    ).not.toBeInTheDocument();
  });

  it('should load nothing until pressed', async () => {
    const voice = mockVoice();
    render(<JyutpingPractice />);
    await answer(true);

    expect(voice.getSaid()).toEqual([]);
    expect(voice.getPrepared()).toEqual([]);
  });
});

describe('JyutpingPractice with the assist keyboard', () => {
  const getSwitch = () => screen.getByRole('button', { name: '輔助鍵盤' });
  const getPointed = () =>
    getColumns().map((column) => column.hasAttribute('data-current'));

  it('should show the keyboard below the board with 輔助鍵盤, keeping what is typed', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    expect(getSwitch()).toHaveAttribute('aria-pressed', 'false');
    expect(queryAssistKeyboard()).not.toBeInTheDocument();

    await user.click(getField(0));
    await user.keyboard('mai');
    await user.click(getSwitch());

    expect(getSwitch()).toHaveAttribute('aria-pressed', 'true');
    expect(getAssistKeyboard()).toHaveAccessibleName('粵拼輔助鍵盤：聲調');
    expect(getAssistKeyboard().closest('form')).toBeNull();
    expect(getTyped()).toEqual(['mai', '', '']);

    await user.click(getSwitch());
    expect(queryAssistKeyboard()).not.toBeInTheDocument();
    expect(getTyped()).toEqual(['mai', '', '']);
  });

  it('should put 輔助鍵盤 beside 聽讀音 in the board, submitting nothing', async () => {
    render(<JyutpingPractice />);
    await findPhrase();

    expect(getSwitch().parentElement).toBe(
      screen.getByRole('button', { name: '聽讀音' }).parentElement,
    );

    await user.click(getSwitch());
    await user.click(getSwitch());
    for (const field of getFields()) {
      expect(field).not.toHaveAttribute('aria-invalid');
    }
  });

  it('should keep the phone keyboard closed while it is on', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    for (const field of getFields()) {
      expect(field).not.toHaveAttribute('inputmode');
    }

    await user.click(getSwitch());
    for (const field of getFields()) {
      expect(field).toHaveAttribute('inputmode', 'none');
    }
  });

  it('should type a phrase field by field with taps alone, and grade it with its 提交', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const reading = readings.get(phrase)!;
    const [first] = reading.split(' ');
    await user.click(getSwitch());

    await tapSyllables(user, first!);
    expect(getTyped()).toEqual([first, '', '']);
    expect(getPointed()).toEqual([false, true, false]);

    await tapSyllables(user, reading.split(' ').slice(1).join(' '));
    expect(getTyped()).toEqual(reading.split(' '));

    // Nothing more fits after the last syllable
    await tapAssistKey(user, '聲母 b');
    expect(getTyped()).toEqual(reading.split(' '));

    await tapAssistKey(user, '提交');
    expect(getMarks().map(({ result }) => result)).toEqual([
      'right',
      'right',
      'right',
    ]);
    expect(screen.getByText('答啱 1 題')).toBeInTheDocument();
  });

  it('should go back to the field before with ⌫ on an empty one, then remove its tone', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getSwitch());

    // Nothing before the first field
    await tapAssistKey(user, '刪除');
    expect(getTyped()).toEqual(['', '', '']);
    expect(getPointed()).toEqual([true, false, false]);

    await tapSyllables(user, 'mai4');
    expect(getPointed()).toEqual([false, true, false]);

    await tapAssistKey(user, '刪除');
    expect(getTyped()).toEqual(['mai4', '', '']);
    expect(getPointed()).toEqual([true, false, false]);

    await tapAssistKey(user, '刪除');
    expect(getTyped()).toEqual(['mai', '', '']);
    expect(getAssistKeyboard()).toHaveAccessibleName('粵拼輔助鍵盤：聲調');
  });

  it('should move the focus with its keys from field to field', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getSwitch());

    // A tone moves on to the next field
    await tapSyllables(user, 'mai4');
    expect(getField(1)).toHaveFocus();

    // ⌫ on an empty field goes back to the one before
    await tapAssistKey(user, '刪除');
    expect(getField(0)).toHaveFocus();
  });

  it('should move the focus by the round that the last key left, even before it shows', async () => {
    render(<JyutpingPractice />);
    const reading = readings.get(await findPhrase())!;
    const keys = reading.split(' ').flatMap(assistKeysOf);
    await user.click(getSwitch());
    for (const name of keys.slice(0, -1)) {
      await tapAssistKey(user, name);
    }
    const [tone, submit] = [keys.at(-1)!, '提交'].map((name) =>
      within(getAssistKeyboard()).getByRole('button', { name }),
    );

    act(() => {
      tone!.click();
      submit!.click();
    });

    expect(screen.getByText('答啱 1 題')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '下一題' })).toHaveFocus();
  });

  it('should stay in place but do nothing once a phrase is answered, until the next', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getSwitch());

    await user.click(getReveal());
    for (const button of within(getAssistKeyboard()).getAllByRole('button')) {
      expect(button).toBeDisabled();
    }

    await user.click(screen.getByRole('button', { name: '下一題' }));
    for (const button of within(getAssistKeyboard()).getAllByRole('button')) {
      expect(button).toBeEnabled();
    }
  });

  describe('kept for the next visit', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should be on at the next visit once turned on, and off once turned off', async () => {
      const { unmount } = render(<JyutpingPractice />);
      await findPhrase();
      await user.click(getSwitch());
      unmount();

      const { unmount: unmountAgain } = render(<JyutpingPractice />);
      await findPhrase();
      expect(getSwitch()).toHaveAttribute('aria-pressed', 'true');
      expect(getAssistKeyboard()).toBeInTheDocument();
      expect(localStorage.getItem('jyutping:assist-keyboard')).not.toBeNull();

      await user.click(getSwitch());
      unmountAgain();
      render(<JyutpingPractice />);
      await findPhrase();
      expect(getSwitch()).toHaveAttribute('aria-pressed', 'false');
      expect(queryAssistKeyboard()).not.toBeInTheDocument();
    });

    it('should be on once the reader turned it on in another game', async () => {
      localStorage.setItem('jyutping:assist-keyboard', '1');
      render(<JyutpingPractice />);
      await findPhrase();

      expect(getSwitch()).toHaveAttribute('aria-pressed', 'true');
      expect(getAssistKeyboard()).toBeInTheDocument();
    });

    it.each(['getItem', 'setItem'] as const)(
      'should be off, and still turn on for the visit, where %s is blocked',
      async (method) => {
        vi.spyOn(Storage.prototype, method).mockImplementation(() => {
          throw new Error('Blocked');
        });
        render(<JyutpingPractice />);
        await findPhrase();
        expect(getSwitch()).toHaveAttribute('aria-pressed', 'false');

        await user.click(getSwitch());
        expect(getSwitch()).toHaveAttribute('aria-pressed', 'true');
        expect(getAssistKeyboard()).toBeInTheDocument();

        await user.click(getSwitch());
        expect(getSwitch()).toHaveAttribute('aria-pressed', 'false');
      },
    );
  });

  it('should show neither the switch nor the keyboard with the score', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getSwitch());

    // By keyboard: Enter submits, and Enter again moves on
    for (let question = 1; question <= 10; question++) {
      await user.click(getField(0));
      await user.keyboard(`${readings.get(await findPhrase())}{Enter}{Enter}`);
    }

    expect(screen.getByText('10/10')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '輔助鍵盤' }),
    ).not.toBeInTheDocument();
    expect(queryAssistKeyboard()).not.toBeInTheDocument();
  });
});
