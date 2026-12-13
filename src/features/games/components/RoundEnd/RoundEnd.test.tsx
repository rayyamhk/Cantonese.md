import { createRef, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@/testing/test-utils';
import { RoundEnd } from './RoundEnd';

const renderRoundEnd = (
  props: Partial<Omit<ComponentProps<typeof RoundEnd>, 'children'>> = {},
) =>
  render(
    <RoundEnd
      verb="答啱"
      round={{ score: 7, total: 10, isCelebrated: false }}
      message="唔錯喎，再接再厲！"
      bestScore={7}
      isNewBest={false}
      restart={() => {}}
      {...props}
    >
      {/* Apart, as a game may lay them out */}
      {({ score, summary }) => (
        <>
          <section aria-label="score">{score}</section>
          <section aria-label="summary">{summary}</section>
        </>
      )}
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
      renderRoundEnd({ round: { score: 9, total: 10, isCelebrated } });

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

  it('should name the button as the game asks', () => {
    renderRoundEnd({ restartLabel: '開始練習' });

    expect(screen.getByRole('button')).toHaveAccessibleName('開始練習');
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
        round: { score: 3, total: 3, isCelebrated: true },
        restart,
        mistakes: { count: 3, playAll: () => {} },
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
      const playAll = vi.fn();
      const restartRef = createRef<HTMLButtonElement>();
      renderRoundEnd({
        round: { score: 1, total: 1, isCelebrated: true },
        restartRef,
        mistakes: { count: 0, playAll },
      });

      const summary = screen.getByRole('region', { name: 'summary' });
      expect(summary).toHaveTextContent(/^錯題庫清晒喇！全部題目$/);
      expect(document.querySelector('[data-confetti]')).toBeInTheDocument();

      const button = screen.getByRole('button', { name: '全部題目' });
      expect(restartRef.current).toBe(button);
      await user.click(button);
      expect(playAll).toHaveBeenCalledOnce();
    });
  });
});
