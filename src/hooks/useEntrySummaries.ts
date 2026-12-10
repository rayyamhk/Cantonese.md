// The only place that loads entry summaries in the browser, and says whether they
// are loading, failed or ready. Nothing else needs to know how a query keeps its
// error, or when it fetches.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { EntrySummary } from '@/features/entries/types';

export type EntrySummariesState<S extends EntrySummary = EntrySummary> =
  | { status: 'loading' } // Also before it is enabled
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; summaries: S[] };

// Each address is a file of summaries from `dataAddresses`, which the build
// writes from validated entries
const fetchEntrySummaries = async <S extends EntrySummary>(address: string) => {
  const response = await fetch(address);
  if (!response.ok) {
    throw new Error(`Failed to fetch the entry summaries at ${address}`);
  }
  return response.json() as Promise<S[]>;
};

const getQueryOptions = <S extends EntrySummary>(address: string) => ({
  queryKey: [address],
  queryFn: () => fetchEntrySummaries<S>(address),
  staleTime: 'static' as const,
  networkMode: 'always' as const, // Fail when offline instead of waiting for the network
});

// Failed once loading has failed, even as it tries again
export const useEntrySummaries = <S extends EntrySummary>(
  address: string,
  { enabled = true }: { enabled?: boolean } = {},
) => {
  const query = useQuery({ ...getQueryOptions<S>(address), enabled });

  const getState = (): EntrySummariesState<S> => {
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
export const useLoadEntrySummaries = <S extends EntrySummary>(
  address: string,
) => {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery(getQueryOptions<S>(address));
};
