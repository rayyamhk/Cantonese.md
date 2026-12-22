// The life of a game's rounds around its board: the items the game loads arrive,
// or fail and are tried again; a round starts from them; each move the game makes is played
// on it; each answer is kept in the game's mistake bank; its score is saved once
// it is over; and another round can start, from every item or from the bank. The
// game keeps only its layout, and what it does with the focus and the keys.

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  emptyMistakeBank,
  rightAnswersNeeded,
} from '@/features/games/lib/mistakeBank';
import { getMistakeNote } from '@/features/games/lib/mistakeMessages';
import type { Round } from '@/features/games/lib/round';
import { createBestScore } from './bestScore';
import { createKeptMistakeBank } from './keptMistakeBank';

type AnyRound = Round<unknown, unknown, unknown>;

type QuestionOf<R extends AnyRound> = Extract<
  R,
  { phase: 'asking' }
>['question'];

// What a round asks about: every item, or only those in the mistake bank
export type RoundKind = 'all' | 'mistakes';

// Why a game has no items yet, when loading them failed
type LoadFailure = { isRetrying: boolean; retry: () => void };

type RoundsOptions<Item, R extends AnyRound> = {
  // What a round asks about, as the game loads it: undefined until it arrives
  items: Item[] | undefined;
  failure: LoadFailure | null;
  // Asks about the candidates, and may make their questions from every item
  startRound: (items: Item[], random: () => number, candidates: Item[]) => R;
  // Where the game keeps its best score, apart from every other game's
  bestScoreKey: string;
  mistakeBank: {
    key: string; // Where the game keeps its bank, apart from every other game's
    // What the bank knows an item by: a change to it takes the item out
    idOf: (item: Item) => string;
    itemOf: (question: QuestionOf<R>) => Item;
  };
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
      // Plays a move once, on the round the last move left. It gives the next
      // round and what else to do, such as where the focus goes, and all it
      // gave is handed back.
      play: <Move extends { round: R }>(
        move: (round: R) => Move,
      ) => Move | undefined;
      // Starts another round of the same kind
      restart: () => void;
      kind: RoundKind;
      // Drops the round for one of another kind. The bank must hold something.
      switchTo: (kind: RoundKind) => void;
      mistakeCount: number; // Questions in the mistake bank
      // How many more right answers in a row take the question on the board out
      // of the bank, or 0 when it is not in it
      rightAnswersNeeded: number;
      // Follows the result of an answer in a round of the bank: how far the
      // question is from leaving it. Empty at any other time.
      mistakeNote: string;
    }
);

// What a game's board takes once a round is on
export type ReadyRounds<R extends AnyRound> = Extract<
  Rounds<R>,
  { status: 'ready' }
>;

type Current<R> = {
  key: number;
  kind: RoundKind;
  round: R | null;
  isNewBest: boolean;
};

export const useRounds = <Item, R extends AnyRound>({
  items,
  failure,
  startRound,
  bestScoreKey,
  mistakeBank: { key: mistakesKey, idOf, itemOf },
}: RoundsOptions<Item, R>): Rounds<R> => {
  // Kept up to date as it is saved, here or in another tab. The server has no
  // storage, so the page's HTML has no best score.
  const store = useMemo(() => createBestScore(bestScoreKey), [bestScoreKey]);
  const bestScore = useSyncExternalStore(
    store.subscribe,
    store.read,
    () => null,
  );
  // Kept the same way, so the page's HTML has an empty bank
  const keptBank = useMemo(
    () => createKeptMistakeBank(mistakesKey),
    [mistakesKey],
  );
  const bank = useSyncExternalStore(
    keptBank.subscribe,
    keptBank.read,
    () => emptyMistakeBank,
  );
  // The button that had the focus is gone once the items arrive
  const [hasRetried, setHasRetried] = useState(false);
  const [current, setCurrent] = useState<Current<R>>({
    key: 0,
    kind: 'all',
    round: null,
    isNewBest: false,
  });

  // The round as the last move left it, even before it shows, so that two
  // moves at once both count
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  }, [current]);
  const change = (next: Current<R>) => {
    latest.current = next;
    setCurrent(next);
  };

  if (!items && failure) {
    return {
      status: 'failed',
      isRetrying: failure.isRetrying,
      retry: () => {
        setHasRetried(true);
        failure.retry();
      },
      bestScore,
    };
  }
  if (!items) {
    return { status: 'loading', bestScore };
  }

  // What the bank holds. A question that the site no longer has is left out.
  const mistakes = items.filter((item) => bank.has(idOf(item)));

  // The first round starts as soon as the items arrive
  if (current.round === null) {
    setCurrent({ ...current, round: startRound(items, Math.random, items) });
    return { status: 'loading', bestScore };
  }

  // Each answer goes to the bank as it is given, and the score is saved as the
  // move that ends the round is played, once. A round of the bank, which may be
  // shorter and asks what the reader has seen, sets no best score.
  const play = <Move extends { round: R }>(
    move: (round: R) => Move,
  ): Move | undefined => {
    const { round: before, kind } = latest.current;
    if (!before) {
      return;
    }
    const played = move(before);
    const after = played.round;
    if (after === before) {
      return played;
    }
    if (after.phase === 'answered' && before.phase === 'asking') {
      keptBank.record(idOf(itemOf(after.question)), after.isRight);
    }
    // Whether the move that ended the round set the best score
    const isNewBest =
      after.phase === 'finished' && before.phase !== 'finished'
        ? kind === 'all' && store.save(after.score)
        : latest.current.isNewBest;
    change({ ...latest.current, round: after, isNewBest });
    return played;
  };

  const start = (kind: RoundKind) => {
    const candidates = kind === 'all' ? items : mistakes;
    // Another tab may have emptied the bank
    if (kind === 'mistakes' && candidates.length === 0) {
      return;
    }
    change({
      key: latest.current.key + 1,
      kind,
      round: startRound(items, Math.random, candidates),
      isNewBest: false,
    });
  };

  const needed =
    current.round.phase === 'finished'
      ? 0
      : rightAnswersNeeded(bank, idOf(itemOf(current.round.question)));

  return {
    status: 'ready',
    round: current.round,
    roundKey: current.key,
    isFocusedOnStart: current.key > 0 || hasRetried,
    isNewBest: current.isNewBest,
    play,
    restart: () => start(current.kind),
    kind: current.kind,
    switchTo: (kind) => {
      if (kind !== current.kind) {
        start(kind);
      }
    },
    mistakeCount: mistakes.length,
    rightAnswersNeeded: needed,
    // Of the bank as it is now, which has the answer once it is played
    mistakeNote:
      current.kind === 'mistakes' && current.round.phase === 'answered'
        ? getMistakeNote(current.round.isRight, needed)
        : '',
    bestScore,
  };
};
