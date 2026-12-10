import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createRounds,
  ROUND_LENGTH,
  type Round,
} from '@/features/games/lib/round';
import { act, renderHook, waitFor } from '@/testing/test-utils';
import { useRounds } from './useRounds';

// A made-up game: each item is its own question, answered right or wrong with
// nothing else to keep
type GameRound = Round<string, null, null>;

const rounds = createRounds<string, string, null, null>({
  toQuestion: (item) => item,
  startAsking: () => null,
});

const KEY = 'test-rounds-best-score';

const answer = (isRight: boolean) => (round: GameRound) =>
  rounds.answer(round, null, isRight);

const items = Array.from({ length: 12 }, (_, index) => `item ${index}`);

type Loaded = {
  items: string[] | undefined;
  failure: { isRetrying: boolean; retry: () => void } | null;
};

// As the game gives them: the items, loaded, unless it says otherwise
const renderRounds = (loaded: Partial<Loaded> = {}) =>
  renderHook(
    ({ items, failure }: Loaded) =>
      useRounds({
        items,
        failure,
        startRound: (items) => rounds.start(items),
        bestScoreKey: KEY,
      }),
    { initialProps: { items, failure: null, ...loaded } },
  );

type Rendered = ReturnType<typeof renderRounds>['result'];

const ready = async (result: Rendered) => {
  await waitFor(() => expect(result.current.status).toBe('ready'));
  const rounds = result.current;
  if (rounds.status !== 'ready') throw new Error('Not ready');
  return rounds;
};

// Answers each question of the round, right or wrong, and moves on
const playRound = async (result: Rendered, answers: boolean[]) => {
  for (const isRight of answers) {
    const { play } = await ready(result);
    act(() => play(answer(isRight)));
    act(() => play(rounds.moveOn));
  }
};

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('useRounds', () => {
  it('should be loading until the items arrive', () => {
    const { result } = renderRounds({ items: undefined });

    expect(result.current).toEqual({ status: 'loading', bestScore: null });
  });

  it('should start a round from the items once they arrive', async () => {
    const { result, rerender } = renderRounds({ items: undefined });

    rerender({ items, failure: null });

    expect(await ready(result)).toMatchObject({
      round: {
        phase: 'asking',
        progress: { number: 1, total: ROUND_LENGTH },
      },
      roundKey: 0,
      isFocusedOnStart: false,
      isNewBest: false,
      bestScore: null,
    });
  });

  it('should give the best score saved', async () => {
    localStorage.setItem(KEY, '7');
    const { result } = renderRounds();

    expect(await ready(result)).toMatchObject({ bestScore: 7 });
  });

  // The server has no storage
  it('should have no best score in the page’s HTML', () => {
    localStorage.setItem(KEY, '7');
    const Rounds = () => {
      const { status, bestScore } = useRounds({
        items: undefined, // As the browser loads them
        failure: null,
        startRound: (items: string[]) => rounds.start(items),
        bestScoreKey: KEY,
      });
      return `${status} ${bestScore}`;
    };

    expect(renderToString(createElement(Rounds))).toBe('loading null');
  });

  it('should ask about the items the game gives', async () => {
    const { result } = renderRounds({ items: items.slice(0, 3) });

    expect((await ready(result)).round).toMatchObject({
      progress: { total: 3 },
    });
  });

  it.each([false, true])(
    'should report a failure, trying again: %s',
    (isRetrying) => {
      const failure = { isRetrying, retry: () => undefined };
      const { result } = renderRounds({ items: undefined, failure });

      expect(result.current).toMatchObject({ status: 'failed', isRetrying });
    },
  );

  it('should try again, and take the focus once the items arrive', async () => {
    const failure = { isRetrying: false, retry: vi.fn() };
    const { result, rerender } = renderRounds({ items: undefined, failure });
    const failed = result.current;
    if (failed.status !== 'failed') throw new Error('Not failed');

    act(() => failed.retry());
    expect(failure.retry).toHaveBeenCalledOnce();
    rerender({ items, failure: null });

    expect(await ready(result)).toMatchObject({ isFocusedOnStart: true });
  });

  it('should play a move on the round', async () => {
    const { result } = renderRounds();
    const { play } = await ready(result);

    act(() => play(answer(true)));

    expect((await ready(result)).round).toMatchObject({
      phase: 'answered',
      progress: { score: 1 },
    });
  });

  it('should play each move on the round that the last one left', async () => {
    const { result } = renderRounds();
    const { play } = await ready(result);

    act(() => {
      play(answer(true));
      play(rounds.moveOn);
    });

    expect((await ready(result)).round).toMatchObject({
      phase: 'asking',
      progress: { number: 2, score: 1 },
    });
  });

  it('should save the score once the round is over, as a new best', async () => {
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(true));

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 10 },
      isNewBest: true,
      bestScore: 10,
    });
    expect(localStorage.getItem(KEY)).toBe('10');
  });

  it('should save a first round that scores 0, but not as a new best', async () => {
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(false));

    expect(await ready(result)).toMatchObject({
      isNewBest: false,
      bestScore: 0,
    });
  });

  it('should keep a higher best score, and say there is no new best', async () => {
    localStorage.setItem(KEY, '9');
    const { result } = renderRounds();

    await playRound(result, [
      true,
      true,
      true,
      true,
      true,
      ...Array(5).fill(false),
    ]);

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 5 },
      isNewBest: false,
      bestScore: 9,
    });
  });

  it('should replace an invalid best score, showing none until then', async () => {
    localStorage.setItem(KEY, 'nonsense');
    const { result } = renderRounds();

    expect(await ready(result)).toMatchObject({ bestScore: null });
    await playRound(result, [true, true, true, ...Array(7).fill(false)]);

    expect(await ready(result)).toMatchObject({
      isNewBest: true,
      bestScore: 3,
    });
  });

  it('should save each round once', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { result, rerender } = renderRounds();

    await playRound(result, Array(10).fill(true));
    // So that saving again would show
    localStorage.removeItem(KEY);
    const { play } = await ready(result);
    act(() => play(rounds.moveOn));
    rerender({ items, failure: null });

    expect(setItem.mock.calls.filter(([key]) => key === KEY)).toHaveLength(1);
  });

  it('should still play, without a best score, when the storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(true));

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 10 },
      isNewBest: false,
      bestScore: null,
    });
  });

  it('should show a best score saved in another tab', async () => {
    const { result } = renderRounds();
    await ready(result);

    act(() => {
      localStorage.setItem(KEY, '7');
      dispatchEvent(new StorageEvent('storage', { key: KEY }));
    });

    expect(result.current.bestScore).toBe(7);
  });

  it('should start a new round with a new key, taking the focus', async () => {
    const { result } = renderRounds();
    await playRound(result, Array(10).fill(true));
    const { restart } = await ready(result);

    act(() => restart());

    expect(await ready(result)).toMatchObject({
      round: { phase: 'asking', progress: { number: 1, score: 0 } },
      roundKey: 1,
      isFocusedOnStart: true,
      isNewBest: false,
      bestScore: 10,
    });
  });
});
