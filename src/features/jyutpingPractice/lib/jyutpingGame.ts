// The rules of a round of 粵拼練習. They know nothing about where a phrase comes
// from, so other content types can supply phrases too.

import {
  CELEBRATED_SHARE,
  createRounds,
  type Round as RoundOf,
} from '@/features/games/lib/round';
import { jyutpingSyllable } from '@/lib/jyutpingFormat';

export type Phrase = {
  text: string;
  jyutping: string; // Its reading: one syllable for each character
  // The idiom it comes from, if any, where a wrong reading can be fixed
  source?: { fileName: string };
  // What to learn from it once answered, if anything. It may hold more than the
  // phrase, so it gives the answer away before.
  meaning?: Meaning;
};

export type Meaning = {
  saying: string; // All of what the phrase is a part of
  explanation: string;
  path: string; // The page to read more on
};

// What tells a phrase from every other. The same text with another reading is
// another phrase.
export const phraseId = ({ text, jyutping }: Phrase) => `${text} ${jyutping}`;

// The syllables of the reading, one for each character
export const readingOf = ({ jyutping }: Phrase) => jyutping.split(' ');

// The longest phrase that fits the board, even on a phone
const MAX_SYLLABLES = 8;

const chineseText = /^\p{Script=Han}+$/u;

// Whether the game can ask about a phrase: each of its characters is Chinese, so
// each has a syllable to show under it, and the phrase fits the board
export const isPlayable = (phrase: Phrase) =>
  chineseText.test(phrase.text) && readingOf(phrase).length <= MAX_SYLLABLES;

// What keeps what is typed from being a syllable: letters, then a tone
export type Problem =
  | 'empty'
  | 'noTone'
  | 'badTone' // Not from 1 to 6
  | 'stopTone' // 7, 8 or 9 on -p, -t or -k, as those who learnt nine tones write
  | 'tooLong' // More than 7 letters
  | 'noLetters' // A tone first
  | 'notLetters'; // Signs that are neither letters nor tones

// A syllable as the reader typed it under its character
type TypedSyllable = {
  typed: string; // Empty until typed
  problem: Problem | null; // None once it is a syllable
};

// How a syllable of an answer turned out
export type Mark = {
  typed: string;
  expected: string; // The syllable of the reading
  isRight: boolean;
};

// What the reader has typed under the characters while asking
type Asking = {
  syllables: TypedSyllable[]; // One for each character
  current: number; // The character being typed, from 0
  canSubmit: boolean;
  hasTriedToSubmit: boolean; // Before it could
};

// What an answered phrase keeps: a mark for each syllable
type Answered = { marks: Mark[] };

type PhraseRound = RoundOf<Phrase, Asking, Answered>;

// A round of the Jyutping practice, whose questions are phrases. It also counts
// the right syllables of every answer so far, in wrong phrases too.
export type Round = PhraseRound & { rightSyllables: number };

// A low score hides what the reader did get right, as one wrong syllable fails
// its phrase
export const getScoreMessage = (
  score: number,
  total: number,
  rightSyllables: number,
) => {
  const share = score / total;

  if (share === 1) {
    return '粵拼大師！';
  }
  if (share >= CELEBRATED_SHARE) {
    return '好掂！';
  }
  if (share >= 0.5) {
    return '唔錯，繼續練！';
  }
  return rightSyllables > 0
    ? `拼啱咗 ${rightSyllables} 個字，好開始！`
    : '慢慢嚟，睇下對照表！'; // The reference below the board
};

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
  if (tone === '') {
    return 'noTone';
  }
  return /[ptk]$/.test(letters) && /^[789]$/.test(tone)
    ? 'stopTone'
    : 'badTone';
};

// Typing more can finish these, so they show only once the reader tries to
// submit
const unfinished = new Set<Problem>(['empty', 'noTone']);

const untyped: TypedSyllable = { typed: '', problem: 'empty' };

const rounds = createRounds<Phrase, Phrase, Asking, Answered>({
  toQuestion: (phrase) => phrase,
  // Nothing typed under any character, from the first
  startAsking: (phrase) => ({
    syllables: readingOf(phrase).map(() => untyped),
    current: 0,
    canSubmit: false,
    hasTriedToSubmit: false,
  }),
});

const counting = (round: PhraseRound, rightSyllables: number): Round => ({
  ...round,
  rightSyllables,
});

export const startRound = (...args: Parameters<typeof rounds.start>) =>
  counting(rounds.start(...args), 0);

// Asks about the phrases in their order
export const startRoundOf = (phrases: Phrase[]) =>
  counting(rounds.startWith(phrases), 0);

const update = (round: Round, change: (asking: Asking) => Asking): Round =>
  round.phase === 'asking'
    ? counting(rounds.update(round, change), round.rightSyllables)
    : round;

// Types under a character. What is typed may hold several syllables, such as
// a pasted reading, which go under the characters after it, as far as the
// last. The reader moves on once a syllable is complete or a space ends it.
export const typeSyllables = (
  round: Round,
  index: number,
  text: string,
): Round =>
  update(round, (asking) => {
    const last = asking.syllables.length - 1;
    const typed = splitSyllables(text).slice(0, last - index + 1);
    const syllables = asking.syllables.with(index, untyped);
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
      ...asking,
      syllables,
      current: Math.min(lastTyped + (isEnded ? 1 : 0), last),
      // A slip that is not a spelling, such as a missing tone, does not use up the try
      canSubmit: syllables.every(({ problem }) => problem === null),
    };
  });

// The problem shown under each character while asking
export const shownProblems = (round: Round): (Problem | null)[] =>
  round.phase === 'asking'
    ? round.asking.syllables.map(({ problem }) =>
        problem && (round.asking.hasTriedToSubmit || !unfinished.has(problem))
          ? problem
          : null,
      )
    : [];

// Moves to the character the reader picks
export const moveTo = (round: Round, index: number): Round =>
  update(round, (asking) => ({ ...asking, current: index }));

// Adds a piece from the assist keyboard, such as gw or a tone, at the end of
// what is typed under the current character, as typing it there would
export const typePiece = (round: Round, piece: string): Round => {
  if (round.phase !== 'asking') {
    return round;
  }
  const { syllables, current } = round.asking;
  return typeSyllables(round, current, syllables[current]!.typed + piece);
};

// Removes letters from the end of what is typed under the current character.
// With none to remove, it goes back to the character before, as Backspace does
// in an empty field.
export const deleteLetters = (round: Round, count: number): Round => {
  if (round.phase !== 'asking') {
    return round;
  }
  const { syllables, current } = round.asking;
  if (count === 0) {
    return current > 0 ? moveTo(round, current - 1) : round;
  }
  const { typed } = syllables[current]!;
  return typeSyllables(
    round,
    current,
    typed.slice(0, Math.max(0, typed.length - count)),
  );
};

// Grades each syllable as typed against the reading
const grade = (round: Extract<Round, { phase: 'asking' }>): Round => {
  const reading = readingOf(round.question);
  const marks = round.asking.syllables.map(({ typed }, index) => ({
    typed,
    expected: reading[index]!,
    isRight: typed === reading[index],
  }));
  const rightCount = marks.filter(({ isRight }) => isRight).length;
  return counting(
    rounds.answer(round, { marks }, rightCount === marks.length),
    round.rightSyllables + rightCount,
  );
};

// Grades the answer. An answer cannot change. One that is not ready is not
// graded, and the reader goes to its first problem.
export const submit = (round: Round): Round => {
  if (round.phase !== 'asking') {
    return round;
  }
  if (!round.asking.canSubmit) {
    return update(round, (asking) => ({
      ...asking,
      hasTriedToSubmit: true,
      current: asking.syllables.findIndex(({ problem }) => problem !== null),
    }));
  }
  return grade(round);
};

// Shows the reading to a reader who does not know it, grading what they typed
// as it is, ready or not. A syllable not typed is wrong.
export const revealAnswer = (round: Round): Round =>
  round.phase === 'asking' ? grade(round) : round;

// Moves on from an answered phrase to the next, or to the score
export const moveOn = (round: Round): Round =>
  round.phase === 'answered'
    ? counting(rounds.moveOn(round), round.rightSyllables)
    : round;
