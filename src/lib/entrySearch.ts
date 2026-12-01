import type { ContentType } from '@/configurations/registry';
import { searchProviders } from '@/configurations/searchProviders';
import type { EntrySummary } from '@/configurations/types';

// The matches, or undefined when there is nothing to search for
export const findMatches = <T extends ContentType>(
  entries: EntrySummary<T>[],
  query: string,
) => {
  const textQuery = normalizeText(query);
  const jyutpingQuery = parseJyutping(query);

  if (!textQuery) {
    return undefined;
  }

  return entries.filter((entry) => {
    const parts = getParts(entry);
    const text = parts.map(({ text }) => normalizeText(text)).join('');
    const jyutping = parts.map(({ jyutping }) => jyutping).join(' ');

    return (
      text.includes(textQuery) ||
      (jyutpingQuery !== undefined && jyutpingQuery.test(jyutping))
    );
  });
};

// A type-safe dispatch helper, see `renderSearchResult` in SearchModal
const getParts = <T extends ContentType>(entry: EntrySummary<T>) =>
  searchProviders[entry.contentType].toSearchParts(entry);

// Turns full-width letters and digits into normal ones
const normalizeWidth = (text: string) => text.normalize('NFKC').toLowerCase();

// Keeps only letters and digits, where every Chinese character is a letter
const normalizeText = (text: string) =>
  normalizeWidth(text).replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Returns an expression that finds the query in Jyutping such as "aa2 zai2", or
 * undefined when the query is not Jyutping.
 *
 * - It starts at the beginning of a syllable: "zai", but not "ai"
 * - Tones and spaces can be left out: "aa zai", "aa2zai2", "aazai"
 * - Only the last syllable can be incomplete: "aa z", but not "a zai"
 */
const parseJyutping = (query: string) => {
  // Every other sign separates syllables like a space does
  const separated = normalizeWidth(query)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

  if (!/^[a-z][a-z1-6 ]*$/.test(separated)) {
    return undefined;
  }

  const pattern = separated
    .replace(/([1-6]) ?(?=[a-z])/g, '$1_') // A tone ends a syllable
    .replace(/ /g, '[1-6]_') // So does a space, where the tone was left out
    .replace(/([a-z])(?=[a-z])/g, '$1(?:[1-6]_)?') // A letter may start the next one
    .replaceAll('_', ' ');

  return new RegExp(`(?:^| )${pattern}`);
};
