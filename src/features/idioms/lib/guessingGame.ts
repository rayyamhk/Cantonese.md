import {
  CELEBRATED_SHARE,
  createRounds,
  type Round as RoundOf,
} from '@/features/games/lib/round';
import { sample } from '@/lib/sample';
import type { Idiom } from './idiomSchema';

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

// What the reader did in a round
export type GuessingAction =
  | { type: 'choose'; option: string } // One of the question's options
  | { type: 'moveOn' }; // To the next question, or to the score

// Where the focus goes after a move: the paper, which shows what changed
export type GuessingFocusTarget = 'paper';

// A move that is refused leaves the same round, and has nothing else to do
export type GuessingMove = {
  round: Round;
  focus?: GuessingFocusTarget; // Stays where it is if left out
  // For a screen reader to say, ahead of any note on the mistake bank, which is
  // known only once the answer is in it. An empty one clears what it said, and
  // one left out keeps it.
  announcement?: string;
};

// Answers the question. An answer cannot change.
const choose = (round: Round, option: string): GuessingMove => {
  if (round.phase !== 'asking' || !round.question.options.includes(option)) {
    return { round };
  }
  const { answer } = round.question.entry;
  const isRight = option === answer;
  return {
    round: rounds.answer(round, { choice: option }, isRight),
    focus: 'paper',
    announcement: isRight ? '答啱！' : `答錯！答案係「${answer}」`,
  };
};

// Moves on from an answered question
const moveOn = (round: Round): GuessingMove => {
  const next = rounds.moveOn(round);
  return next === round
    ? { round }
    : { round: next, focus: 'paper', announcement: '' };
};

export const playGuessing = (
  round: Round,
  action: GuessingAction,
): GuessingMove => {
  switch (action.type) {
    case 'choose':
      return choose(round, action.option);
    case 'moveOn':
      return moveOn(round);
  }
};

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
