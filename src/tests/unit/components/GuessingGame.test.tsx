import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { GuessingGame } from '@/components/content/idioms/GuessingGame';
import { setupFetchMock } from '../mocks/fetch';
import { createSummary } from '../mocks/summaries';
import { render, screen, within } from './test-utils';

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
  const option = getOptions().find(
    ({ textContent }) => (textContent === answerOf(term)) === isRight,
  )!;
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
    expect(getOptions().map(({ textContent }) => textContent)).toContain(
      answerOf(term),
    );
    // The Jyutping would give the answer away before it is time
    expect(screen.queryByText(/mai4/)).not.toBeInTheDocument();
  });

  it('should explain the idiom after a right answer', async () => {
    render(<GuessingGame />);
    const { term } = await answer(true);
    const entry = summaries.find((summary) => summary.term === term)!;

    expect(screen.getByText('估中咗！')).toBeInTheDocument();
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

    expect(screen.getByText('估錯咗！')).toBeInTheDocument();
    expect(screen.getByText(`── ${answerOf(term)}`)).toBeInTheDocument();
    expect(screen.getByText('估中 0 題')).toBeInTheDocument();
    expect(option).toHaveAttribute('data-result', 'wrong');
    expect(getOption(answerOf(term))).toHaveAttribute('data-result', 'right');
  });

  it('should not let the answer change', async () => {
    render(<GuessingGame />);
    const { term } = await answer(false);

    await user.click(getOption(answerOf(term)));

    expect(screen.getByText('估錯咗！')).toBeInTheDocument();
    getOptions().forEach((option) => expect(option).toBeDisabled());
  });

  it('should move on to another term', async () => {
    render(<GuessingGame />);
    const first = await findTerm();
    await answer(true);
    await user.click(screen.getByRole('button', { name: '下一題' }));

    expect(screen.getByText('第 2/10 題')).toBeInTheDocument();
    expect(await findTerm()).not.toBe(first);
    expect(screen.queryByText('估中咗！')).not.toBeInTheDocument();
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
