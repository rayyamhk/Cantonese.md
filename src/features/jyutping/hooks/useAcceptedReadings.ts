// Loads the readings that 粵拼Ladder accepts, which the build writes from
// rime-cantonese's character list, and says whether they are loading, failed
// or ready. Only the ladder needs them, so only its page loads them.

import { useQuery } from '@tanstack/react-query';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { dataAddresses } from '@/lib/addresses';

type AcceptedReadingsState =
  | { status: 'loading' }
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; readings: AcceptedReadings };

const fetchAcceptedReadings = async () => {
  const response = await fetch(dataAddresses.acceptedReadings);
  if (!response.ok) {
    throw new Error('Failed to fetch the accepted readings');
  }
  return response.json() as Promise<AcceptedReadings>;
};

// Failed once loading has failed, even as it tries again
export const useAcceptedReadings = () => {
  const query = useQuery({
    queryKey: ['acceptedReadings'],
    queryFn: fetchAcceptedReadings,
    staleTime: 'static',
    networkMode: 'always', // Fail when offline instead of waiting for the network
  });

  const getState = (): AcceptedReadingsState => {
    if (query.data) {
      return { status: 'ready', readings: query.data };
    }
    // A query forgets its error while it tries again, but not how many it had
    if (query.errorUpdateCount > 0) {
      return { status: 'failed', isRetrying: query.isFetching };
    }
    return { status: 'loading' };
  };

  const retry = async () => {
    if (!query.data) {
      await query.refetch();
    }
  };

  return { state: getState(), retry };
};
