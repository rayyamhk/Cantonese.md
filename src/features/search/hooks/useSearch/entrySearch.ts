import { sortEntries } from '@/features/idioms/lib/entrySelection';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';

// A piece of an idiom that a search looks at, such as its term
type SearchPart = {
  text: string;
  jyutping: string;
};

// What a search looks at in an idiom, the most important first: the term,
// then the answer
const getSearchParts = ({
  term,
  termJyutping,
  answer,
  answerJyutping,
}: Idiom): SearchPart[] => [
  { text: term, jyutping: termJyutping },
  { text: answer, jyutping: answerJyutping },
];

type Range = {
  start: number;
  end: number;
};

type JyutpingQuery = {
  whole: RegExp; // Finds letters that were typed together only within a syllable
  split: RegExp; // Also finds them where they continue into the next syllable
};

// The matches, best first, or undefined when there is nothing to search for.
export const findMatches = (idioms: Idiom[], query: string) => {
  const textQuery = normalizeText(query);
  const jyutpingQuery = parseJyutping(query);

  if (!textQuery) {
    return undefined;
  }

  return sortEntries(idioms, 'newest')
    .map((idiom) => ({
      idiom,
      rank: getRank(getSearchParts(idiom), textQuery, jyutpingQuery),
    }))
    .filter(({ rank }) => rank !== NO_MATCH)
    .toSorted((a, b) => a.rank - b.rank)
    .map(({ idiom }) => idiom);
};

const NO_MATCH = Infinity;

// Puts every match that splits typed letters after every match that does not
const SPLIT_PENALTY = 10;

// The lower, the better
const getRank = (
  parts: SearchPart[],
  textQuery: string,
  jyutpingQuery: JyutpingQuery | undefined,
) => {
  const text = parts.map(({ text }) => normalizeText(text));
  const jyutping = parts.map(({ jyutping }) => jyutping);

  const rankText = (range: Range) => rankRange(range, getRanges(text, ''));
  const rankJyutping = (range: Range) =>
    rankRange(range, getRanges(jyutping, ' '));

  return Math.min(
    NO_MATCH,
    ...findText(text.join(''), textQuery).map(rankText),
    ...findJyutping(jyutping.join(' '), jyutpingQuery?.whole).map(rankJyutping),
    ...findJyutping(jyutping.join(' '), jyutpingQuery?.split).map(
      (range) => rankJyutping(range) + SPLIT_PENALTY,
    ),
  );
};

// Where each text is once they are joined
const getRanges = (texts: string[], separator: string): Range[] =>
  texts.map((text, index) => {
    const start = texts
      .slice(0, index)
      .reduce((sum, { length }) => sum + length + separator.length, 0);

    return { start, end: start + text.length };
  });

const rankRange = ({ start, end }: Range, parts: Range[]) => {
  const index = parts.findIndex(
    (part) => part.start <= start && end <= part.end,
  );
  const part = parts[index];
  const isTerm = index === 0;

  if (!part) return 6; // Across several parts
  if (start > part.start) return isTerm ? 4 : 5;
  if (end < part.end) return isTerm ? 2 : 3;
  return isTerm ? 1 : 3;
};

const findText = (text: string, query: string): Range[] =>
  Array.from({ length: text.length }, (_, index) => index)
    .filter((start) => text.startsWith(query, start))
    .map((start) => ({ start, end: start + query.length }));

const findJyutping = (jyutping: string, query: RegExp | undefined): Range[] => {
  if (!query) return [];

  return [...jyutping.matchAll(/[a-z]+[1-6]/g)].flatMap(({ index: start }) => {
    query.lastIndex = start;
    const [match] = query.exec(jyutping) ?? [];
    if (match === undefined) return [];

    // A syllable is complete even when its tone was left out
    const end = start + match.length;
    return { start, end: /[1-6]/.test(jyutping.charAt(end)) ? end + 1 : end };
  });
};

// Turns full-width letters and digits into normal ones
const normalizeWidth = (text: string) => text.normalize('NFKC').toLowerCase();

// Keeps only letters and digits, where every Chinese character is a letter
const normalizeText = (text: string) =>
  normalizeWidth(text).replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Returns expressions that find the query in Jyutping such as "aa2 zai2", or
 * undefined when the query is not Jyutping.
 *
 * - It starts at the beginning of a syllable: "zai", but not "ai"
 * - Tones and spaces can be left out: "aa zai", "aa2zai2", "aazai"
 * - Only the last syllable can be incomplete: "aa z", but not "a zai"
 */
const parseJyutping = (query: string): JyutpingQuery | undefined => {
  // Every other sign separates syllables like a space does
  const separated = normalizeWidth(query)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

  if (!/^[a-z][a-z1-6 ]*$/.test(separated)) {
    return undefined;
  }

  const whole = separated
    .replace(/([1-6]) ?(?=[a-z])/g, '$1_') // A tone ends a syllable
    .replace(/ /g, '[1-6]_'); // So does a space, where the tone was left out
  const split = whole.replace(/([a-z])(?=[a-z])/g, '$1(?:[1-6]_)?');

  // Sticky, because the search decides where a match may start
  return {
    whole: new RegExp(whole.replaceAll('_', ' '), 'y'),
    split: new RegExp(split.replaceAll('_', ' '), 'y'),
  };
};
