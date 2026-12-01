import type { ContentType } from '@/configurations/registry';
import { searchProviders } from '@/configurations/searchProviders';
import type { EntrySummary } from '@/configurations/types';
import { normalize } from './utils';

// The matches, or undefined when there is nothing to search for
export const findMatches = <T extends ContentType>(
  entries: EntrySummary<T>[],
  query: string,
) => {
  const normalizedQuery = normalize(query);

  if (normalizedQuery.length === 0) {
    return undefined;
  }

  return entries.filter((entry) => {
    const parts = getParts(entry);
    const text = normalize(parts.map(({ text }) => text).join(''));
    const jyutping = normalize(parts.map(({ jyutping }) => jyutping).join(' '));

    // By prepending a space to both strings, we ensure we only match the start of a syllable.
    // Example: Target "nei5 hou2" -> " nei5 hou2" (note the leading space)
    // Query "hou" -> " hou" (Matches!)
    // Query "ou" -> " ou" (Does NOT match, preventing an unwanted infix match on 'h(ou)2')
    return (
      text.includes(normalizedQuery) ||
      ` ${jyutping}`.includes(` ${normalizedQuery.replace(/\s+/g, ' ')}`)
    );
  });
};

// A type-safe dispatch helper, see `renderSearchResult` in SearchModal
const getParts = <T extends ContentType>(entry: EntrySummary<T>) =>
  searchProviders[entry.contentType].toSearchParts(entry);
