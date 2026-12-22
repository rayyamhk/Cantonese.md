// Why an answer in 粵拼練習 is wrong, as the lines that the board shows. It says
// nothing about the grade, which jyutpingGame.ts gives.

import { explainSyllable } from '@/features/jyutping/lib/commonMistakes';
import type { SyllableLookup } from '@/features/jyutping/lib/syllables';
import type { Mark, Phrase } from './jyutpingGame';

const nameCharacters = (characters: string[]) => {
  const [first, second, ...others] = new Set(characters);
  const named = second ? `${first}、${second}` : first;
  return others.length > 0 ? `${named}等` : named;
};

// The letters first, then the tone
const explainMistakes = (typed: string, expected: string) => {
  const { letters, tone } = explainSyllable(typed, expected);
  return [...letters, ...(tone ? [tone] : [])].map(
    ({ explanation }) => explanation,
  );
};

// What went wrong in one syllable. Another reading of its character is no
// mistake in spelling, so no rule explains it.
const explainMark = (
  { typed, expected, isRight }: Mark,
  character: string,
  dictionary: SyllableLookup | undefined,
): string[] =>
  !isRight && dictionary?.readsSyllable(character, typed)
    ? [`都讀得 ${typed}，不過呢度讀 ${expected}。`]
    : explainMistakes(typed, expected);

// Such as 有、人：英文 y 嗰個音，粵拼寫 j。 The lines follow the characters, and
// one explanation shows once, at the first character it is about. A syllable
// that nothing explains is left out. Without the syllable dictionary, such as
// while it loads, the rules alone explain.
export const explainAnswer = (
  { text }: Phrase,
  marks: Mark[],
  dictionary?: SyllableLookup,
): string[] => {
  const characters = [...text];
  const explanations = marks.flatMap((mark, index) => {
    const character = characters[index]!;
    return explainMark(mark, character, dictionary).map((explanation) => ({
      character,
      explanation,
    }));
  });

  return [...Map.groupBy(explanations, ({ explanation }) => explanation)].map(
    ([explanation, group]) =>
      `${nameCharacters(group.map(({ character }) => character))}：${explanation}`,
  );
};
