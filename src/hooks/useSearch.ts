import { useState } from 'react';
import type { Idiom } from '@/features/idioms/idiomSchema';
import { idiomSearchParts } from '@/features/idioms/idiomSearchParts';
import { dataAddresses } from '@/lib/addresses';
import { findMatches } from '@/lib/entrySearch';
import { useEntrySummaries } from './useEntrySummaries';

const LIMIT = 50;

export type SearchState =
  | { status: 'idle' } // Nothing to search for
  | { status: 'loading' }
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; matches: Idiom[]; total: number };

type UseSearchOptions = {
  enabled: boolean;
};

export const useSearch = ({ enabled }: UseSearchOptions) => {
  const { state: loadState, retry } = useEntrySummaries<Idiom>(
    dataAddresses.idiomSummaries,
    { enabled },
  );
  const [query, setQuery] = useState('');

  const summaries = loadState.status === 'ready' ? loadState.summaries : [];

  const getState = (): SearchState => {
    const matches = findMatches(summaries, query, idiomSearchParts);
    if (!matches) {
      return { status: 'idle' };
    }
    if (loadState.status === 'ready') {
      const total = matches.length;
      return { status: 'ready', matches: matches.slice(0, LIMIT), total };
    }
    return loadState;
  };

  const reset = () => setQuery('');

  return {
    query,
    setQuery,
    state: getState(),
    retry, // Tells whether everything is loaded now
    reset,
  };
};
