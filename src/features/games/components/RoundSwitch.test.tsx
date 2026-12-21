import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { ReadyRounds } from '@/features/games/hooks/useRounds';
import type { Round } from '@/features/games/lib/round';
import { render, screen, within } from '@/testing/test-utils';
import { RoundSwitch } from './RoundSwitch';

type GameRound = Round<string, null, null>;

const ready = (rounds: Partial<ReadyRounds<GameRound>> = {}) =>
  ({
    status: 'ready',
    round: { phase: 'finished', score: 0, total: 0, isCelebrated: false },
    roundKey: 0,
    isFocusedOnStart: false,
    isNewBest: false,
    bestScore: null,
    play: () => {},
    playMove: () => undefined,
    restart: () => {},
    kind: 'all',
    switchTo: () => {},
    mistakeCount: 3,
    rightAnswersNeeded: 0,
    ...rounds,
  }) satisfies ReadyRounds<GameRound>;

const getOptions = () =>
  within(screen.getByRole('group', { name: '題目範圍' })).getAllByRole(
    'button',
  );
const getAll = () => screen.getByRole('button', { name: '全部題目' });
const getMistakes = () => screen.getByRole('button', { name: /^錯題庫/ });

describe('RoundSwitch', () => {
  it('should offer every question, then the mistakes with how many there are', () => {
    render(<RoundSwitch rounds={ready()} />);

    expect(getOptions()).toEqual([getAll(), getMistakes()]);
    expect(getMistakes()).toHaveAccessibleName('錯題庫 3 題');
  });

  it.each([
    ['all', 'true', 'false'],
    ['mistakes', 'false', 'true'],
  ] as const)('should say that %s is chosen', (kind, all, mistakes) => {
    render(<RoundSwitch rounds={ready({ kind })} />);

    expect(getAll()).toHaveAttribute('aria-pressed', all);
    expect(getMistakes()).toHaveAttribute('aria-pressed', mistakes);
  });

  it('should switch to the kind pressed', async () => {
    const user = userEvent.setup();
    const switchTo = vi.fn();
    render(<RoundSwitch rounds={ready({ switchTo })} />);

    await user.click(getMistakes());
    expect(switchTo).toHaveBeenLastCalledWith('mistakes');

    await user.click(getAll());
    expect(switchTo).toHaveBeenLastCalledWith('all');
  });

  it('should disable an empty bank, showing 0', () => {
    render(<RoundSwitch rounds={ready({ mistakeCount: 0 })} />);

    expect(getAll()).toBeEnabled();
    expect(getMistakes()).toBeDisabled();
    expect(getMistakes()).toHaveAccessibleName('錯題庫 0 題');
  });

  it.each([
    { status: 'loading' as const, bestScore: null },
    {
      status: 'failed' as const,
      isRetrying: false,
      retry: () => {},
      bestScore: null,
    },
  ])('should be disabled, with no number, while $status', (rounds) => {
    render(<RoundSwitch rounds={rounds} />);

    getOptions().forEach((option) => expect(option).toBeDisabled());
    expect(getAll()).toHaveAttribute('aria-pressed', 'true');
    expect(getMistakes()).toHaveAccessibleName('錯題庫');
  });

  describe('with a warm-up', () => {
    const getWarmUp = () => screen.getByRole('button', { name: '熱身' });
    const warmUp = { isOn: false, start: () => {}, leaveFor: () => {} };

    it('should offer it first', () => {
      render(<RoundSwitch rounds={ready()} warmUp={warmUp} />);

      expect(getOptions()).toEqual([getWarmUp(), getAll(), getMistakes()]);
      expect(getWarmUp()).toHaveAttribute('aria-pressed', 'false');
    });

    it('should start it, whatever the questions do', async () => {
      const user = userEvent.setup();
      const start = vi.fn();
      render(
        <RoundSwitch
          rounds={{ status: 'loading', bestScore: null }}
          warmUp={{ ...warmUp, start }}
        />,
      );

      await user.click(getWarmUp());

      expect(start).toHaveBeenCalledOnce();
    });

    it('should say that it alone is on, and not start it again', async () => {
      const user = userEvent.setup();
      const start = vi.fn();
      render(
        <RoundSwitch
          rounds={ready()}
          warmUp={{ ...warmUp, isOn: true, start }}
        />,
      );

      expect(
        getOptions().map((option) => option.getAttribute('aria-pressed')),
      ).toEqual(['true', 'false', 'false']);
      await user.click(getWarmUp());
      expect(start).not.toHaveBeenCalled();
    });

    it('should leave it for the kind pressed', async () => {
      const user = userEvent.setup();
      const leaveFor = vi.fn();
      const switchTo = vi.fn();
      render(
        <RoundSwitch
          rounds={ready({ switchTo })}
          warmUp={{ ...warmUp, isOn: true, leaveFor }}
        />,
      );

      await user.click(getAll());
      expect(leaveFor).toHaveBeenLastCalledWith('all');
      await user.click(getMistakes());
      expect(leaveFor).toHaveBeenLastCalledWith('mistakes');
      expect(switchTo).not.toHaveBeenCalled();
    });

    it('should be left even before the questions load', async () => {
      const user = userEvent.setup();
      const leaveFor = vi.fn();
      render(
        <RoundSwitch
          rounds={{ status: 'loading', bestScore: null }}
          warmUp={{ ...warmUp, isOn: true, leaveFor }}
        />,
      );

      await user.click(getAll());

      expect(leaveFor).toHaveBeenCalledWith('all');
      expect(getMistakes()).toBeDisabled();
    });
  });
});
