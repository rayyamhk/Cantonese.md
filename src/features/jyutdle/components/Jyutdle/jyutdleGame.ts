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
  type JyutdleAction,
  type JyutdleFocusTarget,
  type JyutdlePlay,
  playJyutdle,
  startJyutdlePlay,
} from '@/features/jyutdle/lib/jyutdlePlay';
import {
  type DailyJyutdle,
  getScheduledTarget,
  type JyutdleSchedule,
} from '@/features/jyutdle/lib/jyutdleSchedule';
import { formatCharacterSyllable } from '@/features/jyutping/lib/characterSyllable';
import { dataAddresses } from '@/lib/addresses';
import { JyutdleBoard } from './JyutdleBoard';

// What is on the board: the day's game, with what the reader has typed and why
// it was refused, which are never kept
export type DailyPlay = { day: string; play: JyutdlePlay };

// As kept, with its guesses alone: they are played again by the rules, so how
// each did is worked out, not kept
type Kept = {
  target: string; // Such as 餐 caan1, so that a replaced target starts over
  guesses: string[]; // Each such as saan1
};

const isKept = (kept: KeptGame): kept is Kept & KeptGame => {
  const { target, guesses } = kept as Partial<Kept>;
  return (
    typeof target === 'string' &&
    Array.isArray(guesses) &&
    guesses.every((guess) => typeof guess === 'string')
  );
};

// Each guess was taken as it was made, so it is not asked of the dictionary
// again: one that pnpm update:readings has since dropped is played again all
// the same, the reader keeps every guess they made, and a game that was over
// ends as it did
const replay = (fresh: JyutdleState, guesses: string[]) => {
  const asTaken = { isAcceptable: () => true };
  let state = fresh;
  for (const guess of guesses) {
    const result = submitGuess(state, guess, asTaken);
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
  JyutdleSchedule,
  DailyPlay,
  JyutdleAction,
  JyutdleFocusTarget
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
    target: formatCharacterSyllable(state.target),
    guesses: state.guesses.map((guess) => guess.syllable),
  }),
  restore: (kept, { day, state }) => {
    // None where the day's target has been replaced since
    if (
      !isKept(kept) ||
      kept.target !== formatCharacterSyllable(state.target)
    ) {
      return undefined;
    }
    const replayed = replay(state, kept.guesses);
    return replayed && { day, state: replayed };
  },
  startBoard: ({ day, state }) => ({ day, play: startJyutdlePlay(state) }),
  gameOf: ({ day, play }) => ({ day, state: play.state }),
  firstFocus: ({ state }) => (state.status === 'playing' ? 'board' : 'end'),
  play: ({ day, play }, action, { prepared }) => {
    const { play: next, ...move } = playJyutdle(play, action, prepared);
    return { ...move, board: { day, play: next } };
  },
  describe: ({ day, state }) =>
    `${describeDate(day)}・${state.target.syllable.length - 1} 個字母＋聲調`,
  announceNewDay: ({ state }) =>
    `新一日嘅題目，一共 ${state.target.syllable.length} 格。`,
  shareText: ({ day, state }) => getJyutdleShareText(day, state),
  nextDayMessage: '今日嘅Jyutdle出咗喇！',
  missingMessage: '搵唔到今日嘅題目，遲啲再試下。',
  tally: {
    started: ({ day, state }) => ({
      event: 'jyutdle-started',
      fields: { day, question: formatCharacterSyllable(state.target) },
    }),
    ended: ({ day, state }) => ({
      event: 'jyutdle-ended',
      fields: {
        day,
        question: formatCharacterSyllable(state.target),
        guesses: state.guesses.length,
        result: state.status === 'won' ? 'solved' : 'failed',
      },
    }),
  },
  devHint: ({ state }) =>
    `開發模式・答案：${state.target.character} ${state.target.syllable}`,
  Board: JyutdleBoard,
};
