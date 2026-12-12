import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from './useDataFile';

// The readings that 粵拼Ladder accepts, from rime-cantonese's character list
export const useAcceptedReadings = () => {
  const { state, retry } = useDataFile<AcceptedReadings>(
    dataAddresses.acceptedReadings,
  );
  return {
    state:
      state.status === 'ready'
        ? { status: state.status, readings: state.data }
        : state,
    retry,
  };
};
