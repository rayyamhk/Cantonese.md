import { useState } from 'react';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { idiomSearchParts } from '@/features/idioms/idiomSearchParts';
import { findMatches } from '@/lib/entrySearch';
import { useEntrySummaries } from './useEntrySummaries';

const LIMIT = 50;

export type SearchScope = ContentType | 'all';

export type SearchState =
  | { status: 'idle' } // Nothing to search for
  | { status: 'loading' }
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; matches: EntrySummary[]; total: number };

type UseSearchOptions = {
  enabled: boolean;
};

export const useSearch = ({ enabled }: UseSearchOptions) => {
  const { state: loadState, retry } = useEntrySummaries('all', { enabled });
  const [scope, setScope] = useState<SearchScope>('all');
  const [query, setQuery] = useState('');

  const summaries =
    loadState.status === 'ready'
      ? loadState.summaries.filter(
          ({ contentType }) => scope === 'all' || contentType === scope,
        )
      : [];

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

  const reset = () => {
    setQuery('');
    setScope('all');
  };

  return {
    query,
    setQuery,
    scope,
    setScope,
    state: getState(),
    retry, // Tells whether everything is loaded now
    reset,
  };
};
