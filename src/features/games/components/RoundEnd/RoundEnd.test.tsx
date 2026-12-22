import { createRef, type ReactNode, type Ref } from 'react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { ReadyRounds } from '@/features/games/hooks/useRounds';
import type { Round } from '@/features/games/lib/round';
import { render, screen } from '@/testing/test-utils';
import { RoundEnd } from './RoundEnd';

type GameRound = Round<string, null, null>;
type FinishedRound = Extract<GameRound, { phase: 'finished' }>;

const finished = (round: Partial<FinishedRound> = {}): FinishedRound => ({
  phase: 'finished',
  score: 7,
  total: 10,
  isCelebrated: false,
  ...round,
});

const ready = (rounds: Partial<ReadyRounds<GameRound>> = {}) =>
  ({
    status: 'ready',
    round: finished(),
    roundKey: 0,
    isFocusedOnStart: false,
    isNewBest: false,
    bestScore: 7,
    play: () => undefined,
    restart: () => {},
    kind: 'all',
    switchTo: () => {},
    mistakeCount: 0,
    rightAnswersNeeded: 0,
    mistakeNote: '',
    ...rounds,
  }) satisfies ReadyRounds<GameRound>;

// Apart, as a game may lay them out
const layOut = ({
  score,
  summary,
}: {
  score: ReactNode;
  summary: ReactNode;
}) => (
  <>
    <section aria-label="score">{score}</section>
    <section aria-label="summary">{summary}</section>
  </>
);

const renderRoundEnd = ({
  restartRef,
  ...rounds
}: Partial<ReadyRounds<GameRound>> & {
  restartRef?: Ref<HTMLButtonElement>;
} = {}) =>
  render(
    <RoundEnd
      rounds={ready(rounds)}
      message="唔錯喎，再接再厲！"
      restartRef={restartRef}
    >
      {layOut}
    </RoundEnd>,
  );

const renderWarmUpEnd = ({
  startPractice = () => {},
  restartRef,
}: {
  startPractice?: () => void;
  restartRef?: Ref<HTMLButtonElement>;
} = {}) =>
  render(
    <RoundEnd
      warmUp={{
        round: finished({ score: 3, total: 3, isCelebrated: true }),
        startPractice,
      }}
      message="熱身完成！"
      restartRef={restartRef}
    >
      {layOut}
    </RoundEnd>,
  );

describe('RoundEnd', () => {
  it('should show the score where the game puts it', () => {
    renderRoundEnd();

    expect(screen.getByRole('region', { name: 'score' })).toHaveTextContent(
      '你答啱咗7/10題',
    );
  });

  it('should show the message and the best score after the score', () => {
    renderRoundEnd();

    const summary = screen.getByRole('region', { name: 'summary' });
    expect(summary).toHaveTextContent('唔錯喎，再接再厲！');
    expect(summary).toHaveTextContent('最高分：7/10');
  });

  it('should read out the whole end of the round at once', () => {
    renderRoundEnd({ isNewBest: true });

    expect(screen.getByRole('status')).toHaveTextContent(
      /^你答啱咗 7\/10 題。唔錯喎，再接再厲！新紀錄！$/,
    );
    expect(screen.getByText('新紀錄！')).toBeInTheDocument();
  });

  it('should show no best score when there is none', () => {
    renderRoundEnd({ bestScore: null });

    expect(screen.queryByText(/最高分/)).not.toBeInTheDocument();
  });

  it.each([true, false])(
    'should throw confetti only for a celebrated round: %s',
    (isCelebrated) => {
      renderRoundEnd({
        round: finished({ score: 9, total: 10, isCelebrated }),
      });

      expect(document.querySelector('[data-confetti]') !== null).toBe(
        isCelebrated,
      );
    },
  );

  it('should start another round', async () => {
    const user = userEvent.setup();
    const restart = vi.fn();
    renderRoundEnd({ restart });

    await user.click(screen.getByRole('button', { name: '再玩一次' }));

    expect(restart).toHaveBeenCalledOnce();
  });

  it('should let the game move the focus to the button', () => {
    const restartRef = createRef<HTMLButtonElement>();
    renderRoundEnd({ restartRef });

    expect(restartRef.current).toBe(
      screen.getByRole('button', { name: '再玩一次' }),
    );
  });

  describe('of the mistake bank', () => {
    it('should say how many are left, with no confetti or best score', async () => {
      const user = userEvent.setup();
      const restart = vi.fn();
      renderRoundEnd({
        round: finished({ score: 3, total: 3, isCelebrated: true }),
        restart,
        kind: 'mistakes',
        mistakeCount: 3,
      });

      const summary = screen.getByRole('region', { name: 'summary' });
      expect(summary).toHaveTextContent(/^錯題庫仲有 3 題再玩一次$/);
      expect(screen.getByRole('status')).toHaveTextContent(
        /^你答啱咗 3\/3 題。錯題庫仲有 3 題$/,
      );
      expect(document.querySelector('[data-confetti]')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '再玩一次' }));
      expect(restart).toHaveBeenCalledOnce();
    });

    it('should celebrate an emptied bank, and lead back to every question', async () => {
      const user = userEvent.setup();
      const switchTo = vi.fn();
      const restartRef = createRef<HTMLButtonElement>();
      renderRoundEnd({
        round: finished({ score: 1, total: 1, isCelebrated: true }),
        restartRef,
        kind: 'mistakes',
        mistakeCount: 0,
        switchTo,
      });

      const summary = screen.getByRole('region', { name: 'summary' });
      expect(summary).toHaveTextContent(/^錯題庫清晒喇！全部題目$/);
      expect(document.querySelector('[data-confetti]')).toBeInTheDocument();

      const button = screen.getByRole('button', { name: '全部題目' });
      expect(restartRef.current).toBe(button);
      await user.click(button);
      expect(switchTo).toHaveBeenCalledExactlyOnceWith('all');
    });
  });

  describe('of a warm-up', () => {
    it('should name its button for the practice, and lead there', async () => {
      const user = userEvent.setup();
      const startPractice = vi.fn();
      const restartRef = createRef<HTMLButtonElement>();
      renderWarmUpEnd({ startPractice, restartRef });

      const button = screen.getByRole('button');
      expect(button).toHaveAccessibleName('開始練習');
      expect(restartRef.current).toBe(button);
      await user.click(button);
      expect(startPractice).toHaveBeenCalledOnce();
    });

    it('should celebrate as a round does, with no best score or bank', () => {
      renderWarmUpEnd();

      const summary = screen.getByRole('region', { name: 'summary' });
      expect(summary).toHaveTextContent(/^熱身完成！開始練習$/);
      expect(screen.getByRole('status')).toHaveTextContent(
        /^你答啱咗 3\/3 題。熱身完成！$/,
      );
      expect(document.querySelector('[data-confetti]')).toBeInTheDocument();
    });
  });
});
