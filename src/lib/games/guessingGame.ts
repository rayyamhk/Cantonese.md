import type { EntrySummary } from '@/configurations/types';
import {
  CELEBRATED_SHARE,
  createRounds,
  type Round as RoundOf,
} from '@/lib/games/round';
import { sample } from '@/lib/sample';

type Idiom = EntrySummary<'idioms'>;

export type Question = {
  entry: Idiom;
  options: string[]; // Answers to choose from, the right one among them
};

const OPTION_COUNT = 4;

// An option this many characters longer or shorter than the answer still looks like it
const LENGTH_TOLERANCE = 1;

const characterCount = (text: string) => [...text].length;

// The answer and three answers of other entries, in a random order. Most answers are
// 2 to 4 characters long, so one that is much longer or shorter would stand out.
export const pickOptions = (
  entry: Idiom,
  entries: Idiom[],
  random = Math.random,
) => {
  // Two entries may share an answer, which must not be offered twice
  const others = [...new Set(entries.map(({ answer }) => answer))].filter(
    (answer) => answer !== entry.answer,
  );
  const isClose = (answer: string) =>
    Math.abs(characterCount(answer) - characterCount(entry.answer)) <=
    LENGTH_TOLERANCE;

  const close = sample(others.filter(isClose), OPTION_COUNT - 1, random);
  const rest = sample(
    others.filter((answer) => !isClose(answer)),
    OPTION_COUNT - 1 - close.length,
    random,
  );

  return sample([entry.answer, ...close, ...rest], OPTION_COUNT, random);
};

export const getScoreMessage = (score: number, total: number) => {
  const share = score / total;

  if (share === 1) {
    return '歇後語大師！';
  }
  if (share >= CELEBRATED_SHARE) {
    return '好犀利！差少少就全中';
  }
  if (share >= 0.5) {
    return '唔錯喎，再接再厲！';
  }
  if (share > 0) {
    return '慢慢嚟，多玩幾次就熟';
  }
  return '唔緊要，睇吓解釋再試過！';
};

type Answered = { choice: string }; // The option the reader chose

// A round of the guessing game, which keeps nothing of its own while asking
export type Round = RoundOf<Question, null, Answered>;

const rounds = createRounds<Idiom, Question, null, Answered>({
  toQuestion: (entry, entries, random) => ({
    entry,
    options: pickOptions(entry, entries, random),
  }),
  startAsking: () => null,
});

export const startRound = rounds.start;

// Answers the question with one of its options. An answer cannot change.
export const choose = (round: Round, option: string): Round =>
  round.phase === 'asking' && round.question.options.includes(option)
    ? rounds.answer(
        round,
        { choice: option },
        option === round.question.entry.answer,
      )
    : round;

// Moves on from an answered question to the next, or to the score
export const moveOn = rounds.moveOn;

export type Result = 'right' | 'wrong';

// How an option turned out: the answer is right, and a wrong choice is wrong
export const resultOf = (round: Round, option: string): Result | undefined => {
  if (round.phase !== 'answered') {
    return undefined;
  }
  if (option === round.question.entry.answer) {
    return 'right';
  }
  return option === round.answered.choice ? 'wrong' : undefined;
};
