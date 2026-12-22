// Checks Jyutping that a person typed for a text, such as an idiom's term. A
// reading is known if a source gives it for the character. One that none does
// may still be right, as the sources miss some, so a person decides: correct
// it, or add it to readingAdditions in acceptedReadings.ts. The common mistakes
// only suggest what is wrong with it.

import type { JyutpingConverter } from '@/lib/jyutpingConverter';
import { explainSyllable } from './commonMistakes';
import type { SyllableLookup } from './syllables';

export type ReadingSources = {
  dictionary: SyllableLookup; // For the accepted readings
  converter: JyutpingConverter; // Knows many changed tones, as 話 in 電話
};

// A text with one syllable for each Chinese character, as the format of an
// entry is checked to have
type ReadText = { text: string; jyutping: string };

type UnknownReading = {
  character: string;
  reading: string;
  nearest: string | undefined; // None if no source reads the character
  explanations: string[]; // Why people mix the two up, if a rule says so
};

const isChinese = (character: string) => /^\p{Script=Han}$/u.test(character);

const matchReadings = ({ text, jyutping }: ReadText) => {
  const syllables = jyutping.split(' ');
  return [...text].filter(isChinese).map((character, index) => ({
    character,
    reading: syllables[index] ?? '',
  }));
};

const lettersOf = (syllable: string) => syllable.slice(0, -1);

// A tone alone explains nothing when the letters differ in a way that no rule
// explains
const explain = (reading: string, known: string) => {
  const { letters, tone } = explainSyllable(reading, known);
  if (letters.length === 0 && lettersOf(reading) !== lettersOf(known)) {
    return [];
  }
  return [...letters, ...(tone ? [tone] : [])].map(
    ({ explanation }) => explanation,
  );
};

// Same letters first, then the fewest mistakes, then the first
const findNearest = (reading: string, known: string[]) => {
  const distance = (each: string) =>
    lettersOf(each) === lettersOf(reading)
      ? 0
      : explain(reading, each).length || Number.MAX_VALUE;
  return known.toSorted((a, b) => distance(a) - distance(b))[0];
};

export const findUnknownReadings = (
  text: string,
  jyutping: string,
  { dictionary, converter }: ReadingSources,
): UnknownReading[] => {
  const picks = converter
    .getJyutpingList(text)
    .filter(([character]) => isChinese(character));

  return matchReadings({ text, jyutping }).flatMap((read, index) => {
    const { character, reading } = read;
    const pick = picks[index]?.[1];
    const known = [
      ...dictionary.getReadings(character),
      ...(pick ? [pick] : []),
    ];
    if (known.includes(reading)) {
      return [];
    }

    const nearest = findNearest(reading, known);
    const explanations = nearest ? explain(reading, nearest) : [];
    return [{ character, reading, nearest, explanations }];
  });
};

export const describeUnknownReading = ({
  character,
  reading,
  nearest,
  explanations,
}: UnknownReading) => {
  const suggestion = !nearest
    ? 'No source reads this character.'
    : explanations.length > 0
      ? `It may be ${nearest}: ${explanations.join('')}`
      : `It may be ${nearest}.`;
  return `${character} ${reading} is unknown. ${suggestion}`;
};
