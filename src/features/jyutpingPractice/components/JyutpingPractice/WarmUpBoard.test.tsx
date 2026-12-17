import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { lessons, teachingOf } from '@/features/jyutpingPractice/lib/warmUp';
import {
  queryAssistKeyboard,
  tapAssistKey,
  tapSyllables,
} from '@/testing/assistKeyboard';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { mockVoice } from '@/testing/mocks/voice';
import { render, screen } from '@/testing/test-utils';
import { JyutpingPractice } from './JyutpingPractice';
import { storageKeys } from './storageKeys';

const syllables = new Map(
  Object.values(lessons)
    .flat()
    .flatMap(({ surnames }) =>
      surnames.map(({ character, syllable }) => [character, syllable]),
    ),
);

const summaries = [
  createTestIdiom('謎面', {
    term: '謎面',
    termJyutping: 'mai4 min6',
    answer: '謎底',
    answerJyutping: 'mai4 dai2',
  }),
];

const getButton = (name: string) => screen.getByRole('button', { name });
const getPhrase = () => screen.getByRole('heading', { level: 2 }).textContent!;
const getStatus = () => screen.getByRole('status');

let user: ReturnType<typeof userEvent.setup>;

// By keyboard: the focus is in the field, then on the button that moves on
const answer = async (isRight: boolean) => {
  const syllable = syllables.get(getPhrase())!;
  await user.keyboard(`${isRight ? syllable : 'ngap1'}{Enter}`);
};

const playAll = async (rightCount: number) => {
  for (let question = 1; question <= 10; question++) {
    await answer(question <= rightCount);
    await user.keyboard('{Enter}');
  }
};

beforeEach(() => {
  localStorage.clear();
  // A reader who has been before, whom the warm-up is not offered to
  localStorage.setItem(storageKeys.warmUpOffered, '1');
  user = userEvent.setup();
  setupFetchMock({ scenario: 'success', summaries });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the warm-up of JyutpingPractice', () => {
  it('should leave no room for a meaning, as a surname has none', async () => {
    const { container } = render(<JyutpingPractice />);
    const getMeaning = () => container.querySelector('[data-meaning]');
    await screen.findByText(/^第 1\/2 題$/);
    await user.click(getButton('睇答案'));
    expect(getMeaning()).toBeInTheDocument();

    await user.click(getButton('熱身'));
    await answer(true);
    expect(getButton('下一題')).toBeEnabled();
    expect(getMeaning()).not.toBeInTheDocument();
  });

  it('should ask about a surname, teaching without giving the answer away', async () => {
    render(<JyutpingPractice />);
    await screen.findByText(/^第 1\/2 題$/);

    await user.click(getButton('熱身'));

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    const surname = { text: getPhrase(), jyutping: '' };
    const { tip, takeaway, spelling } = teachingOf(surname);
    expect(screen.getByText(tip)).toBeInTheDocument();
    expect(screen.getByText(`常見拼法：${spelling}`)).toBeInTheDocument();
    expect(screen.getByText('詩1 史2 試3 時4 市5 事6')).toBeInTheDocument();
    expect(screen.queryByText(takeaway)).not.toBeInTheDocument();
    expect(screen.queryByText(/^仲有/)).not.toBeInTheDocument();
  });

  it('should read the tip out with the field, which has the focus', async () => {
    render(<JyutpingPractice />);

    await user.click(getButton('熱身'));

    const field = screen.getByRole('textbox');
    expect(field).toHaveFocus();
    expect(field).toHaveAccessibleDescription(
      /^串法一樣，.*詩1 史2 試3 時4 市5 事6 常見拼法：[A-Z][a-z]+$/,
    );
  });

  it.each([true, false])(
    'should show and read out what to remember, right or wrong: %s',
    async (isRight) => {
      render(<JyutpingPractice />);
      await user.click(getButton('熱身'));
      const { takeaway, others } = teachingOf({
        text: getPhrase(),
        jyutping: '',
      });

      await answer(isRight);

      expect(screen.getByText(takeaway)).toBeInTheDocument();
      expect(screen.getByText(`仲有：${others}`)).toBeInTheDocument();
      expect(getStatus()).toHaveTextContent(isRight ? /^答啱！/ : /^答錯！/);
      expect(getStatus()).toHaveTextContent(takeaway);
    },
  );

  it('should end with the score, then go on to the practice', async () => {
    render(<JyutpingPractice />);
    await screen.findByText(/^第 1\/2 題$/);
    await user.click(getButton('熱身'));

    await playAll(8);

    expect(getStatus()).toHaveTextContent(/^你答啱咗 8\/10 題。熱身完成！$/);
    expect(document.querySelector('[data-confetti]')).toBeInTheDocument();
    expect(getButton('開始練習')).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(screen.getByText('第 1/2 題')).toBeInTheDocument();
    expect(getButton('全部題目')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('textbox')[0]).toHaveFocus();
  });

  it('should play another', async () => {
    render(<JyutpingPractice />);
    await user.click(getButton('熱身'));
    await playAll(0);

    await user.click(getButton('再熱身'));

    expect(screen.getByText('第 1/10 題')).toBeInTheDocument();
    expect(screen.getByText('答啱 0 題')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('should keep no best score, and nothing in the mistake bank', async () => {
    render(<JyutpingPractice />);
    await user.click(getButton('熱身'));

    await playAll(5);

    // Nothing is kept but that the warm-up was offered
    expect(Object.keys(localStorage)).toEqual([storageKeys.warmUpOffered]);
    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();
    expect(getButton('錯題庫 0 題')).toBeDisabled();
  });

  it('should drop the round under way, and start a new one after it', async () => {
    render(<JyutpingPractice />);
    await screen.findByText(/^第 1\/2 題$/);
    await user.click(getButton('睇答案'));
    await user.click(getButton('下一題'));
    expect(screen.getByText('第 2/2 題')).toBeInTheDocument();

    await user.click(getButton('熱身'));
    await user.click(getButton('全部題目'));

    expect(screen.getByText('第 1/2 題')).toBeInTheDocument();
  });

  it('should leave for the mistake bank', async () => {
    render(<JyutpingPractice />);
    await screen.findByText(/^第 1\/2 題$/);
    await user.click(getButton('睇答案'));

    await user.click(getButton('熱身'));
    await user.click(getButton('錯題庫 1 題'));

    expect(screen.getByText('第 1/1 題')).toBeInTheDocument();
    expect(getButton('錯題庫 1 題')).toHaveAttribute('aria-pressed', 'true');
  });

  it('should play where the phrases fail to load, and lead back to trying again', async () => {
    setupFetchMock({ scenario: 'error' });
    render(<JyutpingPractice />);
    await screen.findByRole('alert');

    await user.click(getButton('熱身'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await answer(true);
    expect(screen.getByText('答啱 1 題')).toBeInTheDocument();

    await user.click(getButton('全部題目'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('should read the surname aloud while asking and after answering', async () => {
    const voice = mockVoice();
    render(<JyutpingPractice />);
    await user.click(getButton('熱身'));
    const syllable = syllables.get(getPhrase())!;

    await user.click(getButton('聽讀音'));
    expect(voice.getSaid()).toEqual([syllable]);

    await user.click(screen.getByRole('textbox'));
    await answer(false);
    await user.click(getButton('聽讀音'));
    expect(voice.getSaid()).toEqual([syllable, syllable]);
  });

  it('should play with the assist keyboard, which stays on into the practice and back', async () => {
    render(<JyutpingPractice />);
    await screen.findByText(/^第 1\/2 題$/);
    await user.click(getButton('輔助鍵盤'));

    await user.click(getButton('熱身'));
    expect(getButton('輔助鍵盤')).toHaveAttribute('aria-pressed', 'true');
    await tapSyllables(user, syllables.get(getPhrase())!);
    await tapAssistKey(user, '提交');
    expect(screen.getByText('答啱 1 題')).toBeInTheDocument();

    await user.click(getButton('全部題目'));
    expect(getButton('輔助鍵盤')).toHaveAttribute('aria-pressed', 'true');
  });

  it('should show neither the assist keyboard nor its switch with the score', async () => {
    render(<JyutpingPractice />);
    await screen.findByText(/^第 1\/2 題$/);
    await user.click(getButton('輔助鍵盤'));
    await user.click(getButton('熱身'));

    await playAll(10);

    expect(getStatus()).toHaveTextContent(/熱身完成！$/);
    expect(
      screen.queryByRole('button', { name: '輔助鍵盤' }),
    ).not.toBeInTheDocument();
    expect(queryAssistKeyboard()).not.toBeInTheDocument();
  });
});
