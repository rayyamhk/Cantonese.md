// Loads a data file that 粵拼Ladder plays with, and says whether it is loading,
// failed or ready. Only the ladder needs such files, so only its page loads
// them.

import { useQuery } from '@tanstack/react-query';

type DataFileState<Data> =
  | { status: 'loading' }
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; data: Data };

const fetchDataFile = async <Data>(address: string) => {
  const response = await fetch(address);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${address}`);
  }
  return response.json() as Promise<Data>;
};

// Failed once loading has failed, even as it tries again
export const useDataFile = <Data>(address: string) => {
  const query = useQuery({
    queryKey: ['dataFile', address],
    queryFn: () => fetchDataFile<Data>(address),
    staleTime: 'static',
    networkMode: 'always', // Fail when offline instead of waiting for the network
  });

  const getState = (): DataFileState<Data> => {
    if (query.data) {
      return { status: 'ready', data: query.data };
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
