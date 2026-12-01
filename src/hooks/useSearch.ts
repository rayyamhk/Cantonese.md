import { useDeferredValue, useState } from 'react';
import type { ContentType } from '@/configurations/registry';
import { findMatches } from '@/lib/entrySearch';
import { useEntrySummariesQueries } from './useQuery';

const LIMIT = 10;

export type SearchScope = ContentType | 'all';

type UseSearchOptions = {
  enabled: boolean;
};

export const useSearch = ({ enabled }: UseSearchOptions) => {
  const queryResults = useEntrySummariesQueries({ enabled });
  const [scope, setScope] = useState<SearchScope>('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const isLoading = queryResults.some((result) => result.isLoading);
  const isError = queryResults.some((result) => result.isError);
  const summaries =
    isLoading || isError
      ? []
      : queryResults.flatMap((result) => result.data ?? []);
  const summariesInScope = summaries.filter(
    ({ contentType }) => scope === 'all' || contentType === scope,
  );
  const results =
    findMatches(summariesInScope, deferredQuery)?.slice(0, LIMIT) ?? [];

  const reset = () => {
    setQuery('');
    setScope('all');
  };

  return {
    query,
    setQuery,
    scope,
    setScope,
    results,
    reset,
    isLoading,
    isError,
  };
};
