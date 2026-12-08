// The rules of a round of 粵拼練習. They know nothing about where a phrase comes
// from, so other content types can supply phrases too.

import { sample } from '@/lib/sample';
import type { ContentType } from '@/configurations/registry';
import { jyutpingSyllable } from '@/configurations/schemas/baseSchema';

export type Phrase = {
  text: string;
  jyutping: string; // Its reading: one syllable for each character
  // Where a wrong reading can be fixed
  source: { contentType: ContentType; fileName: string };
};

const readingOf = ({ jyutping }: Phrase) => jyutping.split(' ');

// The longest phrase that fits the board, even on a phone
const MAX_SYLLABLES = 8;

const chineseText = /^\p{Script=Han}+$/u;

// Whether the game can ask about a phrase: each of its characters is Chinese, so
// each has a syllable to show under it, and the phrase fits the board
export const isPlayable = (phrase: Phrase) =>
  chineseText.test(phrase.text) && readingOf(phrase).length <= MAX_SYLLABLES;

export const ROUND_LENGTH = 10;

// What a question of a round shows, however far the reader has got with it
type Progress = {
  phrases: Phrase[];
  phrase: Phrase;
  number: number; // From 1
  total: number;
  isLast: boolean;
  answeredCount: number;
  score: number;
  streak: number; // Right answers in a row
};

// What keeps what is typed from being a syllable: letters, then a tone
export type Problem =
  | 'empty'
  | 'noTone'
  | 'badTone' // Not from 1 to 6
  | 'tooLong' // More than 7 letters
  | 'noLetters' // A tone first
  | 'notLetters'; // Signs that are neither letters nor tones

// A syllable as the reader typed it under its character
export type TypedSyllable = {
  typed: string; // Empty until typed
  problem: Problem | null; // None once it is a syllable
};

// How a syllable of an answer turned out
export type Mark = {
  typed: string;
  expected: string; // The syllable of the reading
  isRight: boolean;
};

// A round moves from asking to answered for each phrase, then finishes
export type Round =
  | ({
      phase: 'asking';
      syllables: TypedSyllable[]; // One for each character
      current: number; // The character being typed, from 0
      canSubmit: boolean;
      hasTriedToSubmit: boolean; // Before it could
    } & Progress)
  | ({
      phase: 'answered';
      marks: Mark[];
      isRight: boolean; // Every syllable is
    } & Progress)
  | {
      phase: 'finished';
      score: number;
      total: number;
      message: string;
      isCelebrated: boolean;
    };

// A share of right answers that deserves confetti
const CELEBRATED_SHARE = 0.8;

const getScoreMessage = (share: number) => {
  if (share === 1) {
    return '粵拼大師！';
  }
  if (share >= CELEBRATED_SHARE) {
    return '好掂！';
  }
  if (share >= 0.5) {
    return '唔錯，繼續練！';
  }
  return '慢慢嚟，睇下對照表！'; // The reference below the board
};

const ask = (
  phrases: Phrase[],
  index: number,
  score: number,
  streak: number,
): Round => {
  const total = phrases.length;
  const phrase = phrases[index];

  if (!phrase) {
    return {
      phase: 'finished',
      score,
      total,
      message: getScoreMessage(score / total),
      isCelebrated: score / total >= CELEBRATED_SHARE,
    };
  }
  return {
    phase: 'asking',
    phrases,
    phrase,
    number: index + 1,
    total,
    isLast: index === total - 1,
    answeredCount: index,
    score,
    streak,
    syllables: readingOf(phrase).map(() => untyped),
    current: 0,
    canSubmit: false,
    hasTriedToSubmit: false,
  };
};

export const startRound = (phrases: Phrase[], random = Math.random) =>
  ask(sample(phrases, ROUND_LENGTH, random), 0, 0, 0);

// Spelt as the readings of entries are. A syllable that does not exist, such
// as zeoi2, is still one, and is graded wrong rather than refused.
const wellFormedSyllable = new RegExp(`^${jyutpingSyllable.source}$`);

// Where a syllable is complete
const syllableEnd = new RegExp(`(?<=${jyutpingSyllable.source})`);

// A syllable ends where one is complete, so the reader may leave out the
// spaces. A Chinese input method may type letters and digits full width.
const splitSyllables = (input: string) =>
  input
    .normalize('NFKC')
    .toLowerCase()
    .split(/\s+/)
    .flatMap((word) => word.split(syllableEnd))
    .filter(Boolean);

const findProblem = (typed: string): Problem | null => {
  if (wellFormedSyllable.test(typed)) {
    return null;
  }
  if (typed === '') {
    return 'empty';
  }
  if (/[^a-z\d]/.test(typed)) {
    return 'notLetters';
  }
  const [, letters = '', tone = ''] = /^([a-z]*)(\d*)/.exec(typed)!;
  if (letters === '') {
    return 'noLetters';
  }
  if (letters.length > 7) {
    return 'tooLong';
  }
  return tone === '' ? 'noTone' : 'badTone';
};

// Typing more can finish these, so they show only once the reader tries to
// submit
const unfinished = new Set<Problem>(['empty', 'noTone']);

const untyped: TypedSyllable = { typed: '', problem: 'empty' };

// Types under a character. What is typed may hold several syllables, such as
// a pasted reading, which go under the characters after it, as far as the
// last. The reader moves on once a syllable is complete or a space ends it.
export const typeSyllables = (
  round: Round,
  index: number,
  text: string,
): Round => {
  if (round.phase !== 'asking') {
    return round;
  }
  const last = round.syllables.length - 1;
  const typed = splitSyllables(text).slice(0, last - index + 1);
  const syllables = round.syllables.with(index, untyped);
  typed.forEach((syllable, offset) => {
    syllables[index + offset] = {
      typed: syllable,
      problem: findProblem(syllable),
    };
  });
  const lastTyped = index + Math.max(typed.length - 1, 0);
  const isEnded =
    typed.length > 0 &&
    (syllables[lastTyped]!.problem === null || /\s$/.test(text));

  return {
    ...round,
    syllables,
    current: Math.min(lastTyped + (isEnded ? 1 : 0), last),
    // A slip that is not a spelling, such as a missing tone, does not use up the try
    canSubmit: syllables.every(({ problem }) => problem === null),
  };
};

// The problem shown under each character while asking
export const shownProblems = (round: Round): (Problem | null)[] =>
  round.phase === 'asking'
    ? round.syllables.map(({ problem }) =>
        problem && (round.hasTriedToSubmit || !unfinished.has(problem))
          ? problem
          : null,
      )
    : [];

// Moves to the character the reader picks
export const moveTo = (round: Round, index: number): Round =>
  round.phase === 'asking' ? { ...round, current: index } : round;

// Grades each syllable as typed against the reading
const grade = (round: Extract<Round, { phase: 'asking' }>): Round => {
  const reading = readingOf(round.phrase);
  const marks = round.syllables.map(({ typed }, index) => ({
    typed,
    expected: reading[index]!,
    isRight: typed === reading[index],
  }));
  const isRight = marks.every((mark) => mark.isRight);
  const { phrases, phrase, number, total, isLast, score, streak } = round;

  return {
    phase: 'answered',
    phrases,
    phrase,
    number,
    total,
    isLast,
    marks,
    isRight,
    answeredCount: number,
    score: score + (isRight ? 1 : 0),
    streak: isRight ? streak + 1 : 0,
  };
};

// Grades the answer. An answer cannot change. One that is not ready is not
// graded, and the reader goes to its first problem.
export const submit = (round: Round): Round => {
  if (round.phase !== 'asking') {
    return round;
  }
  if (!round.canSubmit) {
    return {
      ...round,
      hasTriedToSubmit: true,
      current: round.syllables.findIndex(({ problem }) => problem !== null),
    };
  }
  return grade(round);
};

// Shows the reading to a reader who does not know it, grading what they typed
// as it is, ready or not. A syllable not typed is wrong.
export const revealAnswer = (round: Round): Round =>
  round.phase === 'asking' ? grade(round) : round;

// Moves on from an answered phrase to the next
export const moveOn = (round: Round): Round =>
  round.phase === 'answered'
    ? ask(round.phrases, round.number, round.score, round.streak)
    : round;
