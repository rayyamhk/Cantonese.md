// Jyutdle as a daily game. Every guess is kept, so that a reload goes on where
// the reader was, and a later visit on its day shows the game as it ended.

import type { DailyGameDefinition } from '@/features/games/components/DailyGame';
import type { KeptGame } from '@/features/games/lib/dailyGame';
import { describeDate } from '@/features/games/lib/dailySchedule';
import {
  buildJyutdleDictionary,
  createJyutdle,
  type JyutdleDictionary,
  type JyutdleState,
  submitGuess,
} from '@/features/jyutdle/lib/jyutdle';
import { getJyutdleShareText } from '@/features/jyutdle/lib/jyutdleBreakdown';
import { jyutdleKeeping } from '@/features/jyutdle/lib/jyutdleKeys';
import {
  type DailyJyutdle,
  formatTarget,
  getScheduledTarget,
  type JyutdleSchedule,
} from '@/features/jyutdle/lib/jyutdleSchedule';
import { dataAddresses } from '@/lib/addresses';
import { JyutdleBoard } from './JyutdleBoard';

// As kept, with its guesses alone: they are played again by the rules, so how
// each did is worked out, not kept
type Kept = {
  target: string; // Such as 餐 caan1, so that a replaced target starts over
  guesses: string[]; // Each such as saan1
  assisted?: boolean; // Only once a guess was made on the assist keyboard
};

const isKept = (kept: KeptGame): kept is Kept & KeptGame => {
  const { target, guesses, assisted } = kept as Partial<Kept>;
  return (
    typeof target === 'string' &&
    Array.isArray(guesses) &&
    guesses.every((guess) => typeof guess === 'string') &&
    (assisted === undefined || typeof assisted === 'boolean')
  );
};

// Each guess was taken as it was made, so one that pnpm update:readings has
// since dropped from the dictionary is played again all the same: the reader
// keeps every guess they made, and a game that was over ends as it did
const replay = (
  fresh: JyutdleState,
  guesses: string[],
  dictionary: JyutdleDictionary,
) => {
  const taken = {
    ...dictionary,
    validSyllables: new Set([...dictionary.validSyllables, ...guesses]),
  };
  let state = fresh;
  for (const guess of guesses) {
    const result = submitGuess(state, guess, taken);
    if (!result.accepted) {
      return undefined;
    }
    state = result.state;
  }
  return state;
};

export const jyutdleGame: DailyGameDefinition<
  DailyJyutdle,
  JyutdleDictionary,
  JyutdleSchedule
> = {
  ...jyutdleKeeping,
  scheduleAddress: dataAddresses.jyutdleSchedule,
  prepare: buildJyutdleDictionary,
  open: (schedule, day) => {
    const target = getScheduledTarget(schedule, day);
    return target && { day, state: createJyutdle(target) };
  },
  isOver: ({ state }) => state.status !== 'playing',
  serialize: ({ state }) => ({
    target: formatTarget(state.target),
    guesses: state.guesses.map((guess) => guess.syllable),
    ...(state.assisted ? { assisted: true } : {}),
  }),
  restore: (kept, { day, state }, dictionary) => {
    // None where the day's target has been replaced since
    if (!isKept(kept) || kept.target !== formatTarget(state.target)) {
      return undefined;
    }
    const replayed = replay(state, kept.guesses, dictionary);
    return (
      replayed && {
        day,
        state: kept.assisted ? { ...replayed, assisted: true } : replayed,
      }
    );
  },
  describe: ({ day, state }) =>
    `${describeDate(day)}・${state.target.syllable.length - 1} 個字母＋聲調`,
  announceNewDay: ({ state }) =>
    `新一日嘅題目，一共 ${state.target.syllable.length} 格。`,
  shareText: ({ day, state }) => getJyutdleShareText(day, state),
  nextDayMessage: '今日嘅Jyutdle出咗喇！',
  missingMessage: '搵唔到今日嘅題目，遲啲再試下。',
  devHint: ({ state }) =>
    `開發模式・答案：${state.target.character} ${state.target.syllable}`,
  Board: JyutdleBoard,
};
