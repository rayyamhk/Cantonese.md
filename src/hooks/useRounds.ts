// The life of a game's rounds around its board: the entries load, or fail and
// are tried again; a round starts from them; each move the game makes is played
// on it; its score is saved once it is over; and another round can start. The
// game keeps only its layout, and what it does with the focus and the keys.

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { useEntrySummaries } from '@/hooks/useEntrySummaries';
import { createBestScore } from '@/lib/games/bestScore';
import type { Round } from '@/lib/games/round';

type AnyRound = Round<unknown, unknown, unknown>;

type RoundsOptions<T extends ContentType, Item, R extends AnyRound> = {
  contentType: T;
  // What a round asks about, made from the entries. The entries themselves
  // unless the game says otherwise.
  toPool?: (summaries: EntrySummary<T>[]) => Item[];
  startRound: (pool: Item[]) => R;
  // Where the game keeps its best score, apart from every other game's
  bestScoreKey: string;
};

export type Rounds<R extends AnyRound> = { bestScore: number | null } & (
  | { status: 'loading' }
  | { status: 'failed'; isRetrying: boolean; retry: () => void }
  | {
      status: 'ready';
      round: R;
      // Put on the board, so that it starts each round afresh
      roundKey: number;
      // Only a round the reader asked for takes the focus, not the first one
      isFocusedOnStart: boolean;
      // The round over set the best score
      isNewBest: boolean;
      // Plays a move on the round the last move left
      play: (move: (round: R) => R) => void;
      restart: () => void;
    }
);

// What a game's board takes once a round is on
export type ReadyRounds<R extends AnyRound> = Extract<
  Rounds<R>,
  { status: 'ready' }
>;

type Current<R> = { key: number; round: R | null; isNewBest: boolean };

export const useRounds = <T extends ContentType, Item, R extends AnyRound>({
  contentType,
  toPool = (summaries) => summaries as Item[],
  startRound,
  bestScoreKey,
}: RoundsOptions<T, Item, R>): Rounds<R> => {
  const { state, retry } = useEntrySummaries(contentType);
  // Kept up to date as it is saved, here or in another tab. The server has no
  // storage, so the page's HTML has no best score.
  const store = useMemo(() => createBestScore(bestScoreKey), [bestScoreKey]);
  const bestScore = useSyncExternalStore(
    store.subscribe,
    store.read,
    () => null,
  );
  // The button that had the focus is gone once the entries arrive
  const [hasRetried, setHasRetried] = useState(false);
  const [current, setCurrent] = useState<Current<R>>({
    key: 0,
    round: null,
    isNewBest: false,
  });

  // The round as the last move left it, even before it shows, so that two
  // moves at once both count
  const latest = useRef<R | null>(null);
  useEffect(() => {
    latest.current = current.round;
  }, [current.round]);

  if (state.status === 'failed') {
    return {
      status: 'failed',
      isRetrying: state.isRetrying,
      retry: () => {
        setHasRetried(true);
        void retry();
      },
      bestScore,
    };
  }
  if (state.status === 'loading') {
    return { status: 'loading', bestScore };
  }

  const start = () => startRound(toPool(state.summaries));

  // The first round starts as soon as the entries arrive
  if (current.round === null) {
    setCurrent({ ...current, round: start() });
    return { status: 'loading', bestScore };
  }

  // The score is saved as the move that ends the round is played, once
  const play = (move: (round: R) => R) => {
    const before = latest.current;
    if (!before) {
      return;
    }
    const after = move(before);
    if (after === before) {
      return;
    }
    latest.current = after;
    // Says whether the move that ended the round set the best score
    const isNewBest =
      after.phase === 'finished' && before.phase !== 'finished'
        ? store.save(after.score)
        : null;
    setCurrent((current) => ({
      ...current,
      round: after,
      isNewBest: isNewBest ?? current.isNewBest,
    }));
  };

  const restart = () => {
    const round = start();
    latest.current = round;
    setCurrent(({ key }) => ({ key: key + 1, round, isNewBest: false }));
  };

  return {
    status: 'ready',
    round: current.round,
    roundKey: current.key,
    isFocusedOnStart: current.key > 0 || hasRetried,
    isNewBest: current.isNewBest,
    play,
    restart,
    bestScore,
  };
};
