// Why an answer in 粵拼練習 is wrong, in the few lines that fit the board. It
// says nothing about the grade, which jyutpingGame.ts gives.

import { findMistakes } from './commonMistakes';
import type { Mark, Phrase } from './jyutpingGame';

// More would be too much to take in, and would not fit
const MAX_LINES = 2;

const nameCharacters = (characters: string[]) => {
  const [first, second, ...others] = new Set(characters);
  const named = second ? `${first}、${second}` : first;
  return others.length > 0 ? `${named}等` : named;
};

// Such as 有、人：英文 y 嗰個音，粵拼寫 j。 One line is about letters and the
// next about a tone, unless only one of these went wrong. The earliest in the
// phrase comes first. A syllable that no rule explains is left out.
export const explainAnswer = ({ text }: Phrase, marks: Mark[]): string[] => {
  const characters = [...text];
  const mistakes = marks.flatMap(({ typed, expected }, index) =>
    findMistakes(typed, expected).map(({ kind, explanation }) => ({
      character: characters[index]!,
      isAboutLetters: kind === 'spelling' || kind === 'sound',
      explanation,
    })),
  );

  // The same explanation shows once, for every character it is about
  const toLines = (some: typeof mistakes) =>
    [...Map.groupBy(some, ({ explanation }) => explanation)].map(
      ([explanation, group]) =>
        `${nameCharacters(group.map(({ character }) => character))}：${explanation}`,
    );
  const letters = toLines(mistakes.filter((each) => each.isAboutLetters));
  const tones = toLines(mistakes.filter((each) => !each.isAboutLetters));

  const [firstLetters] = letters;
  const [firstTone] = tones;
  return firstLetters && firstTone
    ? [firstLetters, firstTone]
    : [...letters, ...tones].slice(0, MAX_LINES);
};
