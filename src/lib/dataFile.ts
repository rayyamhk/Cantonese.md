// Loads a static JSON data file from public/api/ in the browser, and says
// whether it is loading, failed or ready. Nothing else needs to know how a
// query keeps its error, or when it fetches.

import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';

export type DataFileState<Data> =
  | { status: 'loading' } // Also before it is enabled
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; data: Data };

const fetchDataFile = async <Data>(address: string) => {
  const response = await fetch(address);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${address}`);
  }
  return response.json() as Promise<Data>;
};

const dataFileQueryOptions = <Data>(address: string) =>
  queryOptions({
    queryKey: ['dataFile', address] as const,
    queryFn: () => fetchDataFile<Data>(address),
    staleTime: 'static',
    networkMode: 'always', // Fail when offline instead of waiting for the network
  });

// Failed once loading has failed, even as it tries again
export const useDataFile = <Data>(
  address: string,
  { enabled = true }: { enabled?: boolean } = {},
) => {
  const query = useQuery({ ...dataFileQueryOptions<Data>(address), enabled });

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

  // Tries again, and tells whether the file is loaded now
  const retry = async () => {
    if (query.data) return true;
    const { isSuccess } = await query.refetch();
    return isSuccess;
  };

  return { state: getState(), retry };
};

// For loading on demand, such as when the reader asks for something new. Gives
// what an earlier load already has, without fetching again.
export const useLoadDataFile = <Data>(address: string) => {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery(dataFileQueryOptions<Data>(address));
};
