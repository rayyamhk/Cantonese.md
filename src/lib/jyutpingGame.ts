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

// A syllable as the reader typed it
export type TypedSyllable = {
  typed: string;
  isComplete: boolean; // Letters, then a tone from 1 to 6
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
      input: string;
      syllables: TypedSyllable[]; // As typed so far
      canSubmit: boolean;
    } & Progress)
  | ({
      phase: 'answered';
      input: string;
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
    input: '',
    syllables: [],
    canSubmit: false,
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

export const typeInput = (round: Round, input: string): Round => {
  if (round.phase !== 'asking') {
    return round;
  }
  const syllables = splitSyllables(input).map((typed) => ({
    typed,
    isComplete: wellFormedSyllable.test(typed),
  }));
  // A slip that is not a spelling, such as a missing tone, does not use up the try
  const canSubmit =
    syllables.length === readingOf(round.phrase).length &&
    syllables.every(({ isComplete }) => isComplete);

  return { ...round, input, syllables, canSubmit };
};

// Grades each syllable against the reading. An answer cannot change.
export const submit = (round: Round): Round => {
  if (round.phase !== 'asking' || !round.canSubmit) {
    return round;
  }
  const reading = readingOf(round.phrase);
  const marks = round.syllables.map(({ typed }, index) => ({
    typed,
    expected: reading[index]!,
    isRight: typed === reading[index],
  }));
  const isRight = marks.every((mark) => mark.isRight);
  const { phrases, phrase, number, total, isLast, input, score, streak } =
    round;

  return {
    phase: 'answered',
    phrases,
    phrase,
    number,
    total,
    isLast,
    input,
    marks,
    isRight,
    answeredCount: number,
    score: score + (isRight ? 1 : 0),
    streak: isRight ? streak + 1 : 0,
  };
};

// Moves on from an answered phrase to the next
export const moveOn = (round: Round): Round =>
  round.phase === 'answered'
    ? ask(round.phrases, round.number, round.score, round.streak)
    : round;
