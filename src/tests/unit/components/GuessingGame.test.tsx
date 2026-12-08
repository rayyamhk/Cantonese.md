import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GuessingGame } from '@/components/content/idioms/GuessingGame';
import { setupFetchMock } from '../mocks/fetch';
import { createSummary } from '../mocks/summaries';
import { render, screen, waitFor, within } from './test-utils';

// Each answer differs from the others, so a test can tell which option is right
const summaries = Array.from({ length: 12 }, (_, index) =>
  createSummary(`謎面${index + 1}`, {
    termJyutping: `mai4 min6 ${index + 1}`,
    answer: `謎底${index + 1}`,
    answerJyutping: `mai4 dai2 ${index + 1}`,
    explanation: `解釋${index + 1}`,
  }),
);

const findTerm = async () =>
  (await screen.findByRole('heading', { level: 3 })).textContent!;

const answerOf = (term: string) =>
  summaries.find((summary) => summary.term === term)!.answer;

const getOptions = () =>
  within(screen.getByRole('group', { name: '答案選項' })).getAllByRole(
    'button',
  );

const getOption = (name: string) =>
  within(screen.getByRole('group', { name: '答案選項' })).getByRole('button', {
    name,
  });

let user: ReturnType<typeof userEvent.setup>;

const answer = async (isRight: boolean) => {
  const term = await findTerm();
  // By name, which leaves out the number and the mark beside the answer
  const right = getOption(answerOf(term));
  const option = isRight
    ? right
    : getOptions().find((other) => other !== right)!;
  await user.click(option);
  return { term, option };
};

const playRound = async (rightAnswers: number) => {
  for (let question = 1; question <= 10; question++) {
    await answer(question <= rightAnswers);
    await user.click(
      screen.getByRole('button', { name: question < 10 ? '下一題' : '睇結果' }),
    );
  }
};

beforeEach(() => {
  localStorage.clear(); // Finished rounds save a best score
  user = userEvent.setup();
  setupFetchMock({ scenario: 'success', summaries });
});

describe('GuessingGame', () => {
  it('should explain itself and sit at #guess', async () => {
    const { container } = render(<GuessingGame />);

    expect(
      screen.getByRole('heading', { level: 2, name: '估一估' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('歇後語上半句係謎面，揀出啱嘅下半句！'),
    ).toBeInTheDocument();
    expect(container.querySelector('#guess')).toBeInTheDocument();
  });

  it('should show a placeholder until the entries arrive', () => {
    setupFetchMock({ scenario: 'loading' });
    render(<GuessingGame />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('should ask about a term with four options, one of them its answer', async () => {
    render(<GuessingGame />);
    const term = await findTerm();

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(getOptions()).toHaveLength(4);
    expect(getOption(answerOf(term))).toBeInTheDocument();
    // The Jyutping would give the answer away before it is time
    expect(screen.queryByText(/mai4/)).not.toBeInTheDocument();
  });

  it('should explain the idiom after a right answer', async () => {
    render(<GuessingGame />);
    const { term } = await answer(true);
    const entry = summaries.find((summary) => summary.term === term)!;

    expect(screen.getByText('估中咗！', { selector: 'span' })).toBeVisible();
    expect(screen.getByText(`── ${entry.answer}`)).toBeInTheDocument();
    expect(screen.getByText(entry.explanation)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '深入瞭解' })).toHaveAttribute(
      'href',
      `/idioms/${encodeURIComponent(term)}`,
    );
    expect(screen.getByText('估中 1 題')).toBeInTheDocument();
    // The explanation is enough, and the entry has the Jyutping
    expect(screen.queryByText(/mai4/)).not.toBeInTheDocument();
  });

  it('should hide the answer until it is given', async () => {
    render(<GuessingGame />);
    const term = await findTerm();

    expect(screen.getByText('── ？')).toBeInTheDocument();
    expect(screen.queryByText(`── ${answerOf(term)}`)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '下一題' })).toBeDisabled();
  });

  it('should show the right answer after a wrong one', async () => {
    render(<GuessingGame />);
    const { term, option } = await answer(false);

    expect(screen.getByText('估錯咗！', { selector: 'span' })).toBeVisible();
    expect(screen.getByText(`── ${answerOf(term)}`)).toBeInTheDocument();
    expect(screen.getByText('估中 0 題')).toBeInTheDocument();
    expect(option).toHaveAttribute('data-result', 'wrong');
    expect(getOption(answerOf(term))).toHaveAttribute('data-result', 'right');
  });

  it('should not let the answer change', async () => {
    render(<GuessingGame />);
    const { term } = await answer(false);

    await user.click(getOption(answerOf(term)));

    expect(screen.getByText('估錯咗！', { selector: 'span' })).toBeVisible();
    getOptions().forEach((option) => expect(option).toBeDisabled());
  });

  it('should move on to another term', async () => {
    render(<GuessingGame />);
    const first = await findTerm();
    await answer(true);
    await user.click(screen.getByRole('button', { name: '下一題' }));

    expect(screen.getByText('第 2/10 題')).toBeInTheDocument();
    expect(await findTerm()).not.toBe(first);
    expect(
      screen.queryByText('估中咗！', { selector: 'span' }),
    ).not.toBeInTheDocument();
    getOptions().forEach((option) => expect(option).toBeEnabled());
  });

  it('should ask about 10 different terms in a round', async () => {
    render(<GuessingGame />);
    const terms = new Set<string>();

    for (let question = 1; question <= 10; question++) {
      const { term } = await answer(true);
      terms.add(term);
      await user.click(
        screen.getByRole('button', {
          name: question < 10 ? '下一題' : '睇結果',
        }),
      );
    }

    expect(terms.size).toBe(10);
  });

  it.each([
    [10, '歇後語大師！'],
    [7, '唔錯喎，再接再厲！'],
    [0, '唔緊要，睇吓解釋再試過！'],
  ])(
    'should end with a score of %i and a word on it',
    async (score, message) => {
      render(<GuessingGame />);
      await playRound(score);

      expect(screen.getByText('你估中咗')).toBeInTheDocument();
      expect(screen.getByText(`${score}/10`)).toBeInTheDocument();
      expect(screen.getByText(message)).toBeInTheDocument();
      expect(
        screen.queryByRole('group', { name: '答案選項' }),
      ).not.toBeInTheDocument();
    },
  );

  it('should start a new round', async () => {
    render(<GuessingGame />);
    await playRound(3);
    await user.click(screen.getByRole('button', { name: '再玩一次' }));

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(getOptions()).toHaveLength(4);
    getOptions().forEach((option) => expect(option).toBeEnabled());
  });

  it('should report a failure and try again', async () => {
    setupFetchMock({ scenario: 'error' });
    render(<GuessingGame />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '載入失敗，遲啲再試下。',
    );

    setupFetchMock({ scenario: 'success', summaries });
    await user.click(screen.getByRole('button', { name: '再試' }));

    expect(await findTerm()).toMatch(/^謎面/);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('GuessingGame by keyboard and screen reader', () => {
  const getStatus = () => screen.getByRole('status');

  // Focus starts on the first option, as when a reader tabs into the game
  const enterGame = async () => {
    await findTerm();
    getOptions()[0]!.focus();
  };

  it('should leave the focus alone while the page loads', async () => {
    render(<GuessingGame />);
    await findTerm();
    expect(document.body).toHaveFocus();
  });

  it('should show each option its key', async () => {
    render(<GuessingGame />);
    await findTerm();

    getOptions().forEach((option, index) =>
      expect(option).toHaveAttribute('aria-keyshortcuts', `${index + 1}`),
    );
  });

  it.each([1, 2, 3, 4])('should pick option %i by its number', async (key) => {
    render(<GuessingGame />);
    await enterGame();
    const option = getOptions()[key - 1]!;

    await user.keyboard(`${key}`);

    expect(option).toHaveAttribute('data-result');
    expect(
      getOptions().filter((other) => other.dataset['result']),
    ).toHaveLength(option.dataset['result'] === 'right' ? 1 : 2);
  });

  it('should not pick an option while the focus is elsewhere', async () => {
    render(
      <>
        <input aria-label="搜尋" />
        <GuessingGame />
      </>,
    );
    await findTerm();

    await user.click(screen.getByRole('textbox', { name: '搜尋' }));
    await user.keyboard('2');

    getOptions().forEach((option) => expect(option).toBeEnabled());
  });

  it('should move the focus to the answer, and on with Enter', async () => {
    render(<GuessingGame />);
    const { term } = await answer(true);
    const entry = summaries.find((summary) => summary.term === term)!;

    expect(document.activeElement).toHaveTextContent(entry.explanation);

    await user.keyboard('{Enter}');

    expect(screen.getByText('第 2/10 題')).toBeInTheDocument();
    const next = await findTerm();
    expect(document.activeElement).toHaveTextContent(next);
    expect(document.activeElement).toHaveTextContent('── ？');
  });

  it('should follow the link with Enter instead of moving on', async () => {
    render(<GuessingGame />);
    await answer(true);
    screen.getByRole('link', { name: '深入瞭解' }).focus();

    await user.keyboard('{Enter}');

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
  });

  it('should announce a right answer', async () => {
    render(<GuessingGame />);
    await answer(true);
    expect(getStatus()).toHaveTextContent('估中咗！');
  });

  it('should announce a wrong answer with the right one', async () => {
    render(<GuessingGame />);
    const { term } = await answer(false);
    expect(getStatus()).toHaveTextContent(
      `估錯咗！答案係「${answerOf(term)}」`,
    );
  });

  it('should mark the right and the wrong option with more than a colour', async () => {
    render(<GuessingGame />);
    const { term, option } = await answer(false);

    const marks = document.querySelectorAll('#guess [data-mark]');

    expect(marks).toHaveLength(2);
    expect(getOption(answerOf(term))).toContainElement(
      document.querySelector('[data-mark=right]') as HTMLElement,
    );
    expect(option).toContainElement(
      document.querySelector('[data-mark=wrong]') as HTMLElement,
    );
  });

  it('should move the focus to the score and announce it', async () => {
    render(<GuessingGame />);
    await playRound(7);

    expect(document.activeElement).toHaveTextContent('你估中咗7/10題');
    expect(getStatus()).toHaveTextContent(
      '你估中咗 7/10 題。唔錯喎，再接再厲！',
    );
  });

  it('should move the focus to the first question of a new round', async () => {
    render(<GuessingGame />);
    await playRound(3);
    await user.click(screen.getByRole('button', { name: '再玩一次' }));

    expect(document.activeElement).toHaveTextContent(await findTerm());
    expect(getStatus()).toBeEmptyDOMElement();
  });

  const failToLoad = async () => {
    setupFetchMock({ scenario: 'error' });
    render(<GuessingGame />);
    await screen.findByRole('alert');
    return screen.getByRole('button', { name: '再試' });
  };

  it('should keep the failure and the focus while trying again', async () => {
    const button = await failToLoad();
    setupFetchMock({ scenario: 'loading' });
    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent(
      '載入失敗，遲啲再試下。',
    );
  });

  it('should move the focus to the first question once it loads after a failure', async () => {
    const button = await failToLoad();
    setupFetchMock({ scenario: 'success', summaries });
    await user.click(button);
    const term = await screen.findByRole('heading', { level: 3 });

    // The whole page holds the term too, so the focus must be nearer to it
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toContainElement(term);
  });
});

describe('GuessingGame effects', () => {
  const getProgress = () =>
    screen.getByRole('progressbar', { name: '答題進度' });

  const answerAndMoveOn = async (isRight: boolean) => {
    await answer(isRight);
    await user.click(screen.getByRole('button', { name: '下一題' }));
  };

  it('should count the answered questions in the progress bar', async () => {
    render(<GuessingGame />);
    await findTerm();

    expect(getProgress()).toHaveAttribute('aria-valuenow', '0');
    expect(getProgress()).toHaveAttribute('aria-valuemax', '10');

    await answer(true);
    expect(getProgress()).toHaveAttribute('aria-valuenow', '1');

    await user.click(screen.getByRole('button', { name: '下一題' }));
    expect(getProgress()).toHaveAttribute('aria-valuenow', '1');
  });

  it('should count a streak from two right answers in a row', async () => {
    render(<GuessingGame />);

    await answer(true);
    expect(screen.queryByText(/連中/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '下一題' }));
    await answer(true);
    expect(screen.getByText('連中 2 題 🔥')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '下一題' }));
    // Still on show while the next question waits for its answer
    expect(screen.getByText('連中 2 題 🔥')).toBeInTheDocument();

    await answer(true);
    expect(screen.getByText('連中 3 題 🔥')).toBeInTheDocument();
  });

  it('should end a streak on a wrong answer', async () => {
    render(<GuessingGame />);
    await answerAndMoveOn(true);
    await answerAndMoveOn(true);
    await answer(false);

    expect(screen.queryByText(/連中/)).not.toBeInTheDocument();
  });

  it.each([
    [8, true],
    [10, true],
    [7, false],
  ])('should throw confetti for a score of %i: %s', async (score, isThrown) => {
    render(<GuessingGame />);
    await playRound(score);

    expect(document.querySelector('#guess [data-confetti]') !== null).toBe(
      isThrown,
    );
  });
});

describe('GuessingGame best score', () => {
  const KEY = 'guess-best-score';

  const getStatus = () => screen.getByRole('status');

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should show no best score before a round is finished', async () => {
    render(<GuessingGame />);
    await findTerm();

    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();
  });

  it('should show the saved best score beside the title', async () => {
    localStorage.setItem(KEY, '7');
    render(<GuessingGame />);

    expect(await screen.findByText('最高分：7/10')).toBeInTheDocument();
  });

  it('should show none in the HTML from the server, which has no storage', () => {
    localStorage.setItem(KEY, '7');
    const html = renderToString(
      <QueryClientProvider client={new QueryClient()}>
        <GuessingGame />
      </QueryClientProvider>,
    );

    expect(html).toContain('估一估');
    expect(html).not.toContain('最高分');
  });

  it('should save a higher score and say it is a new best', async () => {
    localStorage.setItem(KEY, '6');
    render(<GuessingGame />);
    await playRound(8);

    expect(screen.getByText('新紀錄！')).toBeInTheDocument();
    // Beside the title and on the end screen
    expect(screen.getAllByText('最高分：8/10')).toHaveLength(2);
    expect(screen.queryByText('最高分：6/10')).not.toBeInTheDocument();
    expect(getStatus()).toHaveTextContent(/新紀錄！/);
    expect(localStorage.getItem(KEY)).toBe('8');
  });

  it.each([5, 6])('should keep a best score of 6 over %i', async (score) => {
    localStorage.setItem(KEY, '6');
    render(<GuessingGame />);
    await playRound(score);

    expect(screen.queryByText('新紀錄！')).not.toBeInTheDocument();
    expect(screen.getAllByText('最高分：6/10')).toHaveLength(2);
    expect(getStatus()).not.toHaveTextContent(/新紀錄/);
    expect(localStorage.getItem(KEY)).toBe('6');
  });

  it('should save the first round, calling it a new best', async () => {
    render(<GuessingGame />);
    await playRound(3);

    expect(screen.getByText('新紀錄！')).toBeInTheDocument();
    expect(screen.getAllByText('最高分：3/10')).toHaveLength(2);
  });

  it('should keep the best score for the next round', async () => {
    render(<GuessingGame />);
    await playRound(4);
    await user.click(screen.getByRole('button', { name: '再玩一次' }));
    await findTerm();

    expect(screen.getByText('最高分：4/10')).toBeInTheDocument();
  });

  it('should replace an invalid value, showing none until then', async () => {
    localStorage.setItem(KEY, 'nonsense');
    render(<GuessingGame />);
    await findTerm();
    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();

    await playRound(2);

    expect(screen.getAllByText('最高分：2/10')).toHaveLength(2);
  });

  it('should still play, without a best score, when the storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });
    render(<GuessingGame />);
    await playRound(9);

    expect(screen.getByText('9/10')).toBeInTheDocument();
    expect(screen.queryByText(/最高分|新紀錄/)).not.toBeInTheDocument();
  });

  it('should show a best score saved in another tab', async () => {
    render(<GuessingGame />);
    await findTerm();

    localStorage.setItem(KEY, '5');
    dispatchEvent(new StorageEvent('storage', { key: KEY }));

    await waitFor(() =>
      expect(screen.getByText('最高分：5/10')).toBeInTheDocument(),
    );
  });
});
