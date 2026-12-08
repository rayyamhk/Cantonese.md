import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { JyutpingPractice } from '@/components/features/jyutpingPractice/JyutpingPractice';
import { setupFetchMock } from '../mocks/fetch';
import { createSummary } from '../mocks/summaries';
import { render, screen } from './test-utils';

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
  createSummary(`謎面${character}`, {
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

// The heading is named after the phrase alone, without the syllables under it
const findPhrase = async () =>
  (await screen.findByRole('heading', { level: 2 })).getAttribute(
    'aria-label',
  )!;

// The characters of the phrase, each with what shows under it
const getColumns = () => [
  ...screen.getByRole('heading', { level: 2 }).children,
];

// What shows under each character, or null when nothing does
const getSyllablesShown = () =>
  getColumns().map(
    (column) => column.querySelector('[data-syllable]')?.textContent ?? null,
  );

const getInput = () => screen.getByRole('textbox', { name: '粵拼' });
const getSubmit = () => screen.getByRole('button', { name: '提交' });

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
  await user.type(getInput(), typed);
  await user.click(getSubmit());
  return { phrase, reading, typed };
};

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  localStorage.clear(); // Finished rounds save a best score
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

  it('should take Jyutping as typed, without a phone keyboard changing it', async () => {
    render(<JyutpingPractice />);
    await findPhrase();

    expect(getInput()).toHaveAttribute('autocomplete', 'off');
    expect(getInput()).toHaveAttribute('autocorrect', 'off');
    expect(getInput()).toHaveAttribute('autocapitalize', 'off');
    expect(getInput()).toHaveAttribute('spellcheck', 'false');
  });

  it('should show each syllable under its character as it is typed', async () => {
    render(<JyutpingPractice />);
    await findPhrase();

    expect(getSyllablesShown()).toEqual([null, null, null]);
    expect(screen.getByText('0/3 個字')).toBeInTheDocument();

    await user.type(getInput(), 'MAI4min');

    expect(getSyllablesShown()).toEqual(['mai4', 'min', null]);
    expect(screen.getByText('2/3 個字')).toBeInTheDocument();
  });

  it('should point at the character whose syllable is being typed', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    const getPointed = () =>
      getColumns().map((column) => column.hasAttribute('data-current'));

    expect(getPointed()).toEqual([true, false, false]);

    // Until it has a tone
    await user.type(getInput(), 'mai');
    expect(getPointed()).toEqual([true, false, false]);

    await user.type(getInput(), '4 min');
    expect(getPointed()).toEqual([false, true, false]);

    await user.clear(getInput());
    await user.type(getInput(), readings.get(phrase)!);
    expect(getPointed()).toEqual([false, false, false]);

    await user.click(getSubmit());
    expect(getPointed()).toEqual([false, false, false]);
  });

  it('should allow submitting once each character has a syllable with a tone', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();

    expect(getSubmit()).toBeDisabled();

    await user.type(getInput(), 'mai4 min');
    expect(getSubmit()).toBeDisabled();

    await user.clear(getInput());
    await user.type(getInput(), readings.get(phrase)!);
    expect(getSubmit()).toBeEnabled();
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

  it('should allow one try only', async () => {
    render(<JyutpingPractice />);
    await answer(false);

    expect(getInput()).toBeDisabled();
    expect(getSubmit()).toBeDisabled();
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
    await user.type(
      getInput(),
      `  ${reading.toUpperCase().replaceAll(' ', '')}`,
    );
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
    expect(getInput()).toBeEnabled();
    expect(getInput()).toHaveValue('');
  });
});

describe('JyutpingPractice by keyboard and screen reader', () => {
  const getStatus = () => screen.getByRole('status');

  it('should announce a right answer', async () => {
    render(<JyutpingPractice />);
    await answer(true);
    expect(getStatus()).toHaveTextContent(/^答啱！$/);
  });

  it('should announce a wrong answer with each wrong syllable and its right reading', async () => {
    render(<JyutpingPractice />);
    const { phrase, reading, typed } = await answer(false);
    const character = [...phrase].at(-1);
    const expected = reading.split(' ').at(-1);
    const wrong = typed.split(' ').at(-1);

    expect(getStatus()).toHaveTextContent(
      new RegExp(`^答錯！「${character}」係 ${expected}，唔係 ${wrong}。$`),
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

  it('should announce nothing at the start of a new round', async () => {
    render(<JyutpingPractice />);
    await playRound(3);
    await user.click(screen.getByRole('button', { name: '再玩一次' }));
    await findPhrase();
    expect(getStatus()).toBeEmptyDOMElement();
  });

  it('should describe the input with the phrase it asks about', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    expect(getInput()).toHaveAccessibleDescription(phrase);

    await answer(true);
    await user.click(screen.getByRole('button', { name: '下一題' }));

    const next = await findPhrase();
    expect(getInput()).toHaveAccessibleDescription(next);
  });

  it('should read the phrase alone while syllables show under it', async () => {
    render(<JyutpingPractice />);
    const phrase = await findPhrase();
    await user.type(getInput(), 'mai4 min6');

    expect(
      screen.getByRole('heading', { level: 2, name: phrase }),
    ).toBeInTheDocument();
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
    await user.click(getInput());

    await user.keyboard(`${readings.get(phrase)!}{Enter}`);
    expect(screen.getByRole('button', { name: '下一題' })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(await findPhrase()).not.toBe(phrase);
    expect(screen.getByText('第 2/10 題')).toBeInTheDocument();
    expect(getInput()).toHaveFocus();
  });

  it('should not submit with Enter before each character has a syllable', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.click(getInput());

    await user.keyboard('mai4 min6{Enter}');

    expect(getInput()).toBeEnabled();
    expect(getInput()).toHaveFocus();
    expect(screen.getByRole('button', { name: '下一題' })).toBeDisabled();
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

  it('should move the focus to the input of a new round', async () => {
    render(<JyutpingPractice />);
    await playRound(3);
    await user.click(screen.getByRole('button', { name: '再玩一次' }));
    await findPhrase();
    expect(getInput()).toHaveFocus();
  });

  it('should move the focus to the input once it loads after a failure', async () => {
    setupFetchMock({ scenario: 'error' });
    render(<JyutpingPractice />);
    await screen.findByRole('alert');

    setupFetchMock({ scenario: 'success', summaries });
    await user.click(screen.getByRole('button', { name: '再試' }));
    await findPhrase();
    expect(getInput()).toHaveFocus();
  });

  it('should announce nothing while asking', async () => {
    render(<JyutpingPractice />);
    await findPhrase();
    await user.type(getInput(), 'mai4');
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
    expect(screen.getAllByText('最高分：7/10').length).toBeGreaterThan(0);
    expect(localStorage.getItem(KEY)).toBe('7');
    expect(localStorage.getItem('guess-best-score')).toBe('3');
  });

  it('should keep a higher best score', async () => {
    localStorage.setItem(KEY, '9');
    render(<JyutpingPractice />);
    expect(await screen.findByText('最高分：9/10')).toBeInTheDocument();

    await playRound(7);

    expect(screen.queryByText('新紀錄！')).not.toBeInTheDocument();
    expect(screen.getAllByText('最高分：9/10').length).toBeGreaterThan(0);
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
