// Loads the common characters that 粵拼字梯 may show a syllable with, which the
// build writes from Unihan's school grades, and says whether they are loading,
// failed or ready. Only the ladder needs them, so only its page loads them.

import { useQuery } from '@tanstack/react-query';
import type { CommonCharacters } from '@/features/jyutping/lib/commonCharacters';
import { dataAddresses } from '@/lib/addresses';

type CommonCharactersState =
  | { status: 'loading' }
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; characters: CommonCharacters };

const fetchCommonCharacters = async () => {
  const response = await fetch(dataAddresses.commonCharacters);
  if (!response.ok) {
    throw new Error('Failed to fetch the common characters');
  }
  return response.json() as Promise<CommonCharacters>;
};

// Failed once loading has failed, even as it tries again
export const useCommonCharacters = () => {
  const query = useQuery({
    queryKey: ['commonCharacters'],
    queryFn: fetchCommonCharacters,
    staleTime: 'static',
    networkMode: 'always', // Fail when offline instead of waiting for the network
  });

  const getState = (): CommonCharactersState => {
    if (query.data) {
      return { status: 'ready', characters: query.data };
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
