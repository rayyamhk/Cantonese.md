// Why an answer in 粵拼練習 is wrong, in the few lines that fit the board. It
// says nothing about the grade, which jyutpingGame.ts gives.

import type { AcceptedReadings } from './acceptedReadings';
import { findMistakes } from './commonMistakes';
import type { Mark, Phrase } from './jyutpingGame';

// More would be too much to take in, and would not fit
const MAX_LINES = 2;

const nameCharacters = (characters: string[]) => {
  const [first, second, ...others] = new Set(characters);
  const named = second ? `${first}、${second}` : first;
  return others.length > 0 ? `${named}等` : named;
};

const lettersOf = (syllable: string) => syllable.replace(/\d$/, '');

type Explanation = { isAboutLetters: boolean; explanation: string };

// What went wrong in one syllable. Another reading of its character is no
// mistake in spelling, so no rule explains it.
const explainSyllable = (
  { typed, expected, isRight }: Mark,
  ownReadings: string[] = [],
): Explanation[] =>
  !isRight && ownReadings.includes(typed)
    ? [
        {
          isAboutLetters: lettersOf(typed) !== lettersOf(expected),
          explanation: `都讀得 ${typed}，不過呢度讀 ${expected}。`,
        },
      ]
    : findMistakes(typed, expected).map(({ kind, explanation }) => ({
        isAboutLetters: kind === 'spelling' || kind === 'sound',
        explanation,
      }));

// Such as 有、人：英文 y 嗰個音，粵拼寫 j。 One line is about letters and the
// next about a tone, unless only one of these went wrong. The earliest in the
// phrase comes first. A syllable that nothing explains is left out.
// Without the readings, such as while they load, the rules alone explain.
export const explainAnswer = (
  { text }: Phrase,
  marks: Mark[],
  readings: AcceptedReadings = {},
): string[] => {
  const characters = [...text];
  const explanations = marks.flatMap((mark, index) => {
    const character = characters[index]!;
    return explainSyllable(mark, readings[character]).map((each) => ({
      character,
      ...each,
    }));
  });

  // The same explanation shows once, for every character it is about
  const toLines = (some: typeof explanations) =>
    [...Map.groupBy(some, ({ explanation }) => explanation)].map(
      ([explanation, group]) =>
        `${nameCharacters(group.map(({ character }) => character))}：${explanation}`,
    );
  const letters = toLines(explanations.filter((each) => each.isAboutLetters));
  const tones = toLines(explanations.filter((each) => !each.isAboutLetters));

  const [firstLetters] = letters;
  const [firstTone] = tones;
  return firstLetters && firstTone
    ? [firstLetters, firstTone]
    : [...letters, ...tones].slice(0, MAX_LINES);
};
