import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { mockScreenPosition } from '@/testing/mocks/screenPosition';
import { act, render, screen, within } from '@/testing/test-utils';
import { GuessingGame } from './GuessingGame';

// Each answer differs from the others, so a test can tell which option is right
const summaries = Array.from({ length: 12 }, (_, index) =>
  createTestIdiom(`謎面${index + 1}`, {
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
    expect(screen.getByText('睇住謎面，揀啱個謎底')).toBeInTheDocument();
    expect(container.querySelector('#guess')).toBeInTheDocument();
  });

  it('should neither ask about the idiom of its page nor count it as a mistake', async () => {
    localStorage.setItem('guess-mistakes', '{"謎面1":0,"謎面2":0}');
    setupFetchMock({ scenario: 'success', summaries: summaries.slice(0, 5) });
    render(<GuessingGame exceptFileName="謎面1" />);
    const terms = [];

    for (let question = 1; question <= 4; question++) {
      await findTerm();
      expect(screen.queryByRole('button', { name: '謎底1' })).toBeNull();
      terms.push((await answer(true)).term);
      await user.click(
        screen.getByRole('button', {
          name: question < 4 ? '下一題' : '睇結果',
        }),
      );
    }

    expect(terms.toSorted()).toEqual(['謎面2', '謎面3', '謎面4', '謎面5']);
    expect(
      screen.getByRole('button', { name: '錯題庫 1 題' }),
    ).toBeInTheDocument();
  });

  it('should show what its page puts under the board', () => {
    render(<GuessingGame>睇全部歇後語</GuessingGame>);
    expect(screen.getByText('睇全部歇後語')).toBeInTheDocument();
  });

  it('should show a placeholder until the entries arrive', () => {
    setupFetchMock({ scenario: 'loading' });
    render(<GuessingGame />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('should load the entries only once it is near the screen', async () => {
    const { move } = mockScreenPosition({ isNear: false });
    render(<GuessingGame />);

    expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();

    act(() => move(true));

    expect(await findTerm()).toMatch(/^謎面/);
    expect(fetch).toHaveBeenCalledOnce();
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

    expect(screen.getByText('答啱！', { selector: 'span' })).toBeVisible();
    expect(screen.getByText(`── ${entry.answer}`)).toBeInTheDocument();
    expect(screen.getByText(entry.explanation)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '了解多啲' })).toHaveAttribute(
      'href',
      `/idioms/${encodeURIComponent(term)}`,
    );
    expect(screen.getByText('答啱 1 題')).toBeInTheDocument();
    // The explanation is enough, and the entry has the Jyutping
    expect(screen.queryByText(/mai4/)).not.toBeInTheDocument();
  });

  it('should open the idiom in a new tab, so that the round is not lost', async () => {
    render(<GuessingGame />);
    await answer(true);

    expect(screen.getByRole('link', { name: '了解多啲' })).toHaveAttribute(
      'target',
      '_blank',
    );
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

    expect(screen.getByText('答錯！', { selector: 'span' })).toBeVisible();
    expect(screen.getByText(`── ${answerOf(term)}`)).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
    expect(option).toHaveAttribute('data-result', 'wrong');
    expect(getOption(answerOf(term))).toHaveAttribute('data-result', 'right');
  });

  it('should not let the answer change', async () => {
    render(<GuessingGame />);
    const { term } = await answer(false);

    await user.click(getOption(answerOf(term)));

    expect(screen.getByText('答錯！', { selector: 'span' })).toBeVisible();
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
      screen.queryByText('答啱！', { selector: 'span' }),
    ).not.toBeInTheDocument();
    getOptions().forEach((option) => expect(option).toBeEnabled());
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

      expect(screen.getByText('你答啱咗')).toBeInTheDocument();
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
    screen.getByRole('link', { name: '了解多啲' }).focus();

    await user.keyboard('{Enter}');

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
  });

  it('should announce a right answer', async () => {
    render(<GuessingGame />);
    await answer(true);
    expect(getStatus()).toHaveTextContent('答啱！');
  });

  it('should announce a wrong answer with the right one', async () => {
    render(<GuessingGame />);
    const { term } = await answer(false);
    expect(getStatus()).toHaveTextContent(`答錯！答案係「${answerOf(term)}」`);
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

    expect(document.activeElement).toHaveTextContent('你答啱咗7/10題');
    expect(getStatus()).toHaveTextContent(
      '你答啱咗 7/10 題。唔錯喎，再接再厲！',
    );
  });

  it('should lead from the score to 再玩一次 with Tab', async () => {
    render(<GuessingGame />);
    await playRound(7);

    await user.tab();

    expect(screen.getByRole('button', { name: '再玩一次' })).toHaveFocus();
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

  it('should show no best score before a round is finished', async () => {
    render(<GuessingGame />);
    await findTerm();

    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();
  });

  it('should show the saved best score only once the round is over', async () => {
    localStorage.setItem(KEY, '7');
    render(<GuessingGame />);
    await findTerm();
    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();

    await playRound(6);

    expect(screen.getByText('最高分：7/10')).toBeInTheDocument();
    expect(screen.queryByText('新紀錄！')).not.toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBe('7');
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
    expect(screen.getAllByText(/最高分/)).toHaveLength(1);
    expect(screen.getByText('最高分：8/10')).toBeInTheDocument();
    expect(getStatus()).toHaveTextContent(/新紀錄！/);
    expect(localStorage.getItem(KEY)).toBe('8');
  });
});

describe('GuessingGame mistake bank', () => {
  it('should keep an idiom answered wrong, by its file, apart from the other game', async () => {
    localStorage.setItem('jyutping-mistakes', '{"謎面 mai4 min6":1}');
    render(<GuessingGame />);

    const { term } = await answer(false);

    const { fileName } = summaries.find((summary) => summary.term === term)!;
    expect(JSON.parse(localStorage.getItem('guess-mistakes')!)).toEqual({
      [fileName]: 0,
    });
    expect(localStorage.getItem('jyutping-mistakes')).toBe(
      '{"謎面 mai4 min6":1}',
    );
  });
});

describe('GuessingGame rounds of the mistake bank', () => {
  const keep = (counts: Record<string, number>) =>
    localStorage.setItem('guess-mistakes', JSON.stringify(counts));

  const getAll = () =>
    within(screen.getByRole('group', { name: '題目範圍' })).getByRole(
      'button',
      { name: '全部題目' },
    );
  const getMistakes = () => screen.getByRole('button', { name: /^錯題庫/ });

  // On to a round of the idioms in these files
  const playMistakes = async (counts: Record<string, number>) => {
    keep(counts);
    render(<GuessingGame />);
    await findTerm();
    await user.click(getMistakes());
  };

  const moveOn = () =>
    user.click(screen.getByRole('button', { name: /^(下一題|睇結果)$/ }));

  it('should start with every idiom, and show the switch disabled until they load', async () => {
    keep({ 謎面1: 0 });
    render(<GuessingGame />);
    expect(getAll()).toBeDisabled();
    expect(getMistakes()).toHaveAccessibleName('錯題庫');

    await findTerm();

    expect(getAll()).toHaveAttribute('aria-pressed', 'true');
    expect(getMistakes()).toHaveAccessibleName('錯題庫 1 題');
    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
  });

  it('should open the bank with the first mistake, saying nothing new of the answer', async () => {
    render(<GuessingGame />);
    await findTerm();
    expect(getMistakes()).toBeDisabled();

    await answer(false);

    expect(getMistakes()).toBeEnabled();
    expect(getMistakes()).toHaveAccessibleName('錯題庫 1 題');
    expect(
      screen.getByText('答錯！', { selector: 'span' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).not.toHaveTextContent('由頭計過');
  });

  it('should ask only the idioms in the bank, ready for the keys', async () => {
    await playMistakes({ 謎面1: 0, 謎面2: 0 });

    expect(screen.getByText('第 1/2 題')).toBeInTheDocument();
    expect(getMistakes()).toHaveAttribute('aria-pressed', 'true');
    const first = await findTerm();

    await user.keyboard('1'); // The paper has the focus
    expect(screen.getByText('第 1/2 題')).toBeInTheDocument();
    await moveOn();

    expect([first, await findTerm()].toSorted()).toEqual(['謎面1', '謎面2']);
  });

  it('should offer four options for the only idiom in the bank', async () => {
    await playMistakes({ 謎面1: 0 });

    expect(getOptions()).toHaveLength(4);
    expect(getOption('謎底1')).toBeInTheDocument();
  });

  it.each([
    [0, true, '答啱！仲差 2 次'],
    [1, true, '答啱！仲差 1 次'],
    [2, true, '答啱！已移出錯題庫'],
    [2, false, '答錯！由頭計過'],
  ])(
    'should say after %i right answers, then one that is right: %s, %s',
    async (count, isRight, line) => {
      await playMistakes({ 謎面1: count });

      await answer(isRight);

      expect(screen.getByText(line, { selector: 'span' })).toBeInTheDocument();
      // Read out with the rest of the result
      expect(screen.getByRole('status').textContent).toBe(
        isRight ? line : '答錯！答案係「謎底1」。由頭計過',
      );
    },
  );

  it('should say how many are left at the end, and play them again', async () => {
    localStorage.setItem('guess-best-score', '9');
    await playMistakes({ 謎面1: 0 });
    await answer(true);
    await moveOn();

    expect(screen.getByText('1/1')).toBeInTheDocument();
    expect(
      screen.getByText('錯題庫仲有 1 題', { selector: 'p:not([role])' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();
    expect(document.querySelector('[data-confetti]')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '再玩一次' }));

    expect(await findTerm()).toBe('謎面1');
    expect(screen.getByText('第 1/1 題')).toBeInTheDocument();
    expect(localStorage.getItem('guess-best-score')).toBe('9');
  });

  it('should celebrate emptying the bank, then go back to every idiom', async () => {
    await playMistakes({ 謎面1: 2 });
    await answer(true);
    await moveOn();

    expect(
      screen.getByText('錯題庫清晒喇！', { selector: 'p:not([role])' }),
    ).toBeInTheDocument();
    expect(document.querySelector('[data-confetti]')).toBeInTheDocument();
    expect(getMistakes()).toBeDisabled();

    // From the score, which has the focus, to the button after it
    await user.tab();
    await user.keyboard('{Enter}');

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(getAll()).toHaveAttribute('aria-pressed', 'true');
  });

  it('should drop the round when it switches back', async () => {
    await playMistakes({ 謎面1: 0, 謎面2: 0 });
    await answer(true);

    await user.click(getAll());

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
  });

  it('should leave out an idiom that was removed', async () => {
    keep({ 謎面1: 0, 生草藥: 0 });
    render(<GuessingGame />);
    await findTerm();

    expect(getMistakes()).toHaveAccessibleName('錯題庫 1 題');
  });
});
