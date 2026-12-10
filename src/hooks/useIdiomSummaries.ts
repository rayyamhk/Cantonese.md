// The only place that loads the idiom summaries in the browser, and says whether
// they are loading, failed or ready. Nothing else needs to know how a query keeps
// its error, or when it fetches.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Idiom } from '@/features/idioms/idiomSchema';
import { dataAddresses } from '@/shared/lib/addresses';

export type IdiomSummariesState =
  | { status: 'loading' } // Also before it is enabled
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; summaries: Idiom[] };

// The build writes the file from validated idioms
const fetchIdiomSummaries = async () => {
  const response = await fetch(dataAddresses.idiomSummaries);
  if (!response.ok) {
    throw new Error('Failed to fetch the idiom summaries');
  }
  return response.json() as Promise<Idiom[]>;
};

const queryOptions = {
  queryKey: ['idioms'],
  queryFn: fetchIdiomSummaries,
  staleTime: 'static' as const,
  networkMode: 'always' as const, // Fail when offline instead of waiting for the network
};

// Failed once loading has failed, even as it tries again
export const useIdiomSummaries = ({
  enabled = true,
}: { enabled?: boolean } = {}) => {
  const query = useQuery({ ...queryOptions, enabled });

  const getState = (): IdiomSummariesState => {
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
export const useLoadIdiomSummaries = () => {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery(queryOptions);
};
