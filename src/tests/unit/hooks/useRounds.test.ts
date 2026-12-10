import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { EntrySummary } from '@/configurations/types';
import { useRounds } from '@/hooks/useRounds';
import { createRounds, ROUND_LENGTH, type Round } from '@/lib/games/round';
import { act, renderHook, waitFor } from '../components/test-utils';
import { setupFetchMock } from '../mocks/fetch';
import { createSummaries } from '../mocks/summaries';

// A made-up game: each question is the term of an entry, answered right or
// wrong with nothing else to keep
type Idiom = EntrySummary<'idioms'>;
type GameRound = Round<string, null, null>;

const rounds = createRounds<Idiom, string, null, null>({
  toQuestion: ({ term }) => term,
  startAsking: () => null,
});

const KEY = 'test-rounds-best-score';

const answer = (isRight: boolean) => (round: GameRound) =>
  rounds.answer(round, null, isRight);

const summaries = createSummaries(12);

const renderRounds = (
  toPool?: (summaries: Idiom[]) => Idiom[],
  scenario: 'success' | 'error' | 'loading' = 'success',
) => {
  setupFetchMock(
    scenario === 'success' ? { scenario, summaries } : { scenario },
  );
  return renderHook(() =>
    useRounds({
      summariesAddress: '/api/idioms.json',
      toPool,
      startRound: (pool) => rounds.start(pool),
      bestScoreKey: KEY,
    }),
  );
};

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
  it('should be loading until the entries arrive', () => {
    const { result } = renderRounds(undefined, 'loading');

    expect(result.current).toEqual({ status: 'loading', bestScore: null });
  });

  it('should start a round from the entries once they arrive', async () => {
    const { result } = renderRounds();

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
        summariesAddress: '/api/idioms.json',
        startRound: (pool: Idiom[]) => rounds.start(pool),
        bestScoreKey: KEY,
      });
      return `${status} ${bestScore}`;
    };

    expect(
      renderToString(
        createElement(
          QueryClientProvider,
          { client: new QueryClient() },
          createElement(Rounds),
        ),
      ),
    ).toBe('loading null');
  });

  it('should make the pool from the entries', async () => {
    const { result } = renderRounds((entries) => entries.slice(0, 3));

    expect((await ready(result)).round).toMatchObject({
      progress: { total: 3 },
    });
  });

  it('should report a failure and try again, taking the focus once it loads', async () => {
    const { result } = renderRounds(undefined, 'error');

    await waitFor(() => expect(result.current.status).toBe('failed'));
    expect(result.current).toMatchObject({ isRetrying: false });

    setupFetchMock({ scenario: 'success', summaries });
    const failed = result.current;
    if (failed.status !== 'failed') throw new Error('Not failed');
    act(() => failed.retry());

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
    rerender();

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
