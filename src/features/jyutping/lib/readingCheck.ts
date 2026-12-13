// Checks Jyutping that a person typed for a text, such as an idiom's term. A
// reading is known if a source gives it for the character. One that none does
// may still be right, as the sources miss some, so a person decides: correct
// it, or approve it in approvedReadings.ts. The common mistakes only suggest
// what is wrong with it.

import type { JyutpingConverter } from '@/lib/jyutpingConverter';
import type { AcceptedReadings } from './acceptedReadings';
import type { ApprovedReading } from './approvedReadings';
import { findMistakes } from './commonMistakes';

export type ReadingSources = {
  acceptedReadings: AcceptedReadings;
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

// A tone alone explains nothing when the letters differ too
const explain = (reading: string, known: string) => {
  const mistakes = findMistakes(reading, known);
  const isExplained =
    lettersOf(reading) === lettersOf(known) ||
    mistakes.some(({ kind }) => kind === 'spelling' || kind === 'sound');
  return isExplained ? mistakes.map(({ explanation }) => explanation) : [];
};

// Same letters first, then the fewest mistakes, then the first
const findNearest = (reading: string, known: string[]) => {
  const distance = (each: string) =>
    lettersOf(each) === lettersOf(reading)
      ? 0
      : explain(reading, each).length || Number.MAX_VALUE;
  return known.toSorted((a, b) => distance(a) - distance(b))[0];
};

const isReadingOf =
  ({ character, reading }: { character: string; reading: string }) =>
  (other: { character: string; reading: string }) =>
    other.character === character && other.reading === reading;

export const findUnknownReadings = (
  text: string,
  jyutping: string,
  { acceptedReadings, converter }: ReadingSources,
  approved: ApprovedReading[],
): UnknownReading[] => {
  const picks = converter
    .getJyutpingList(text)
    .filter(([character]) => isChinese(character));

  return matchReadings({ text, jyutping }).flatMap((read, index) => {
    const { character, reading } = read;
    const pick = picks[index]?.[1];
    const known = [
      ...(acceptedReadings[character] ?? []),
      ...(pick ? [pick] : []),
    ];
    if (known.includes(reading) || approved.some(isReadingOf(read))) {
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

// Approvals to take out, as no text has their reading any more
export const findUnusedApprovals = (
  texts: ReadText[],
  approved: ApprovedReading[],
) => {
  const readings = texts.flatMap(matchReadings);
  return approved.filter((approval) => !readings.some(isReadingOf(approval)));
};
