import type { EntrySummary } from '@/configurations/types';

type Idiom = EntrySummary<'idioms'>;

export type Question = {
  entry: Idiom;
  options: string[]; // Answers to choose from, the right one among them
};

export const ROUND_LENGTH = 10;

const OPTION_COUNT = 4;

// An option this many characters longer or shorter than the answer still looks like it
const LENGTH_TOLERANCE = 1;

// Takes `count` items at random, each equally likely, without changing `items`
const sample = <T>(items: T[], count: number, random: () => number) => {
  const pool = [...items];
  return Array.from({ length: Math.min(count, pool.length) }).flatMap(() =>
    pool.splice(Math.floor(random() * pool.length), 1),
  );
};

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

export const createRound = (
  entries: Idiom[],
  random = Math.random,
): Question[] =>
  sample(entries, ROUND_LENGTH, random).map((entry) => ({
    entry,
    options: pickOptions(entry, entries, random),
  }));

// A share of right answers that deserves confetti
const CELEBRATED_SHARE = 0.8;

export const isCelebrated = (score: number, total: number) =>
  score / total >= CELEBRATED_SHARE;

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

// What a question of a round shows, however far the reader has got with it
type Progress = {
  questions: Question[];
  question: Question;
  number: number; // From 1
  total: number;
  isLast: boolean;
  answeredCount: number;
  score: number;
  streak: number; // Right answers in a row
};

// A round moves from asking to answered for each question, then finishes
export type Round =
  | ({ phase: 'asking' } & Progress)
  | ({ phase: 'answered'; choice: string; isRight: boolean } & Progress)
  | {
      phase: 'finished';
      score: number;
      total: number;
      message: string;
      isCelebrated: boolean;
    };

const ask = (
  questions: Question[],
  index: number,
  score: number,
  streak: number,
): Round => {
  const total = questions.length;
  const question = questions[index];

  if (!question) {
    return {
      phase: 'finished',
      score,
      total,
      message: getScoreMessage(score, total),
      isCelebrated: isCelebrated(score, total),
    };
  }
  return {
    phase: 'asking',
    questions,
    question,
    number: index + 1,
    total,
    isLast: index === total - 1,
    answeredCount: index,
    score,
    streak,
  };
};

export const startRound = (entries: Idiom[], random = Math.random) =>
  ask(createRound(entries, random), 0, 0, 0);

// Answers the question with one of its options. An answer cannot change.
export const choose = (round: Round, option: string): Round => {
  if (round.phase !== 'asking' || !round.question.options.includes(option)) {
    return round;
  }
  const isRight = option === round.question.entry.answer;
  return {
    ...round,
    phase: 'answered',
    choice: option,
    isRight,
    answeredCount: round.number,
    score: round.score + (isRight ? 1 : 0),
    streak: isRight ? round.streak + 1 : 0,
  };
};

// Moves on from an answered question to the next, or to the score
export const moveOn = (round: Round): Round =>
  round.phase === 'answered'
    ? ask(round.questions, round.number, round.score, round.streak)
    : round;

export type Result = 'right' | 'wrong';

// How an option turned out: the answer is right, and a wrong choice is wrong
export const resultOf = (round: Round, option: string): Result | undefined => {
  if (round.phase !== 'answered') {
    return undefined;
  }
  if (option === round.question.entry.answer) {
    return 'right';
  }
  return option === round.choice ? 'wrong' : undefined;
};
