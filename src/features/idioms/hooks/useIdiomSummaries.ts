// The only place that loads the idiom summaries in the browser, and says whether
// they are loading, failed or ready. Nothing else needs to know how a query keeps
// its error, or when it fetches.

import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile, useLoadDataFile } from '@/lib/dataFile';

type IdiomSummariesState =
  | { status: 'loading' } // Also before it is enabled
  | { status: 'failed'; isRetrying: boolean }
  | { status: 'ready'; summaries: Idiom[] };

// Failed once loading has failed, even as it tries again
export const useIdiomSummaries = (options?: { enabled?: boolean }) => {
  const { state, retry } = useDataFile<Idiom[]>(
    dataAddresses.idiomSummaries,
    options,
  );
  const summariesState: IdiomSummariesState =
    state.status === 'ready'
      ? { status: 'ready', summaries: state.data }
      : state;
  return { state: summariesState, retry };
};

// For loading on demand, such as when the reader asks for something new. Gives
// what an earlier load already has, without fetching again.
export const useLoadIdiomSummaries = () =>
  useLoadDataFile<Idiom[]>(dataAddresses.idiomSummaries);
