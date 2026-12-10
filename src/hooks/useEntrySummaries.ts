// The only place that loads entry summaries in the browser, and says whether they
// are loading, failed or ready. Nothing else needs to know how a query keeps its
// error, or when it fetches.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { dataAddresses } from '@/lib/addresses';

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

// Failed once loading has failed, even as it tries again
export const useEntrySummaries = <T extends ContentType>(
  contentType: T,
  { enabled = true }: { enabled?: boolean } = {},
) => {
  const query = useQuery({ ...getQueryOptions(contentType), enabled });

  const getState = (): EntrySummariesState<T> => {
    if (query.data) {
      return { status: 'ready', summaries: query.data };
    }
    // A query forgets its error while it tries again, but not how many it had
    if (query.errorUpdateCount > 0) {
      return { status: 'failed', isRetrying: query.isFetching };
    }
    return { status: 'loading' };
  };

  // Tries again, and tells whether the summaries are loaded now
  const retry = async () => {
    if (query.data) return true;
    const { isSuccess } = await query.refetch();
    return isSuccess;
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
