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
