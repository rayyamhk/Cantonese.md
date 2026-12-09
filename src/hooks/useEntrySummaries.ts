// The only place that loads entry summaries in the browser, and says whether they
// are loading, failed or ready. Nothing else needs to know how a query keeps its
// error, or when it fetches.

import { useQueries, useQueryClient } from '@tanstack/react-query';
import { contentTypes, type ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { dataAddresses } from '@/lib/addresses';

// One content type, or every one of them
type Scope = ContentType | 'all';

const contentTypesIn = (scope: Scope): ContentType[] =>
  scope === 'all' ? contentTypes : [scope];

export type EntrySummariesState<T extends ContentType = ContentType> =
  | { status: 'loading' } // Also before it is enabled
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; summaries: EntrySummary<T>[] };

const fetchEntrySummaries = async <T extends ContentType>(contentType: T) => {
  const response = await fetch(dataAddresses.entrySummaries(contentType));
  if (!response.ok) {
    throw new Error(`Failed to fetch ${contentType} entry summaries`);
  }
  // The build writes these files from validated entries
  return response.json() as Promise<EntrySummary<T>[]>;
};

const getQueryOptions = <T extends ContentType>(contentType: T) => ({
  queryKey: [contentType],
  queryFn: () => fetchEntrySummaries(contentType),
  staleTime: 'static' as const,
  networkMode: 'always' as const, // Fail when offline instead of waiting for the network
});

// Ready once every content type in the scope is loaded, and failed while any of
// the rest has failed, even as it tries again
export const useEntrySummaries = <T extends ContentType>(
  scope: T | 'all', // With 'all', T is every content type
  { enabled = true }: { enabled?: boolean } = {},
) => {
  const queries = useQueries({
    queries: contentTypesIn(scope).map((contentType) => ({
      ...getQueryOptions(contentType),
      enabled,
    })),
  });
  const unloaded = queries.filter(({ data }) => !data);

  const getState = (): EntrySummariesState<T> => {
    if (unloaded.length === 0) {
      const summaries = queries.flatMap(({ data }) => data ?? []);
      return {
        status: 'ready',
        summaries: summaries as EntrySummary<T>[],
      };
    }
    // A query forgets its error while it tries again, but not how many it had
    if (unloaded.some(({ errorUpdateCount }) => errorUpdateCount > 0)) {
      const isRetrying = unloaded.some(({ isFetching }) => isFetching);
      return { status: 'failed', isRetrying };
    }
    return { status: 'loading' };
  };

  // Tries again what is not loaded, and tells whether everything is loaded now
  const retry = async () => {
    const results = await Promise.all(unloaded.map(({ refetch }) => refetch()));
    return results.every(({ isSuccess }) => isSuccess);
  };

  return { state: getState(), retry };
};

// For loading on demand, such as when the reader asks for something new. Gives
// what an earlier load already has, without fetching again.
export const useLoadEntrySummaries = <T extends ContentType>(
  contentType: T,
) => {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery(getQueryOptions(contentType));
};
