import { useState } from 'react';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { findMatches } from '@/lib/entrySearch';
import { useEntrySummariesQueries } from './useQuery';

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
  const queries = useEntrySummariesQueries({ enabled });
  const [scope, setScope] = useState<SearchScope>('all');
  const [query, setQuery] = useState('');

  const summaries = queries
    .flatMap(({ data }) => data ?? [])
    .filter(({ contentType }) => scope === 'all' || contentType === scope);

  const matches = findMatches(summaries, query);
  const unloaded = queries.filter(({ data }) => !data);

  const getState = (): SearchState => {
    if (!matches) {
      return { status: 'idle' };
    }

    if (unloaded.length === 0) {
      const total = matches.length;
      return { status: 'ready', matches: matches.slice(0, LIMIT), total };
    }

    // Counts the failures, because a query forgets its error while it tries again
    if (unloaded.some(({ errorUpdateCount }) => errorUpdateCount > 0)) {
      const isRetrying = unloaded.some(({ isFetching }) => isFetching);
      return { status: 'failed', isRetrying };
    }

    return { status: 'loading' };
  };

  // Tells whether everything is loaded now
  const retry = async () => {
    const results = await Promise.all(unloaded.map(({ refetch }) => refetch()));
    return results.every(({ isSuccess }) => isSuccess);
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
    retry,
    reset,
  };
};
