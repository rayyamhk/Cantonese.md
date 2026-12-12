import type { LadderSchedule } from '@/features/jyutping/lib/ladderSchedule';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from './useDataFile';

// The start and target that 粵拼Ladder gives each day
export const useLadderSchedule = () => {
  const { state, retry } = useDataFile<LadderSchedule>(
    dataAddresses.ladderSchedule,
  );
  return {
    state:
      state.status === 'ready'
        ? { status: state.status, schedule: state.data }
        : state,
    retry,
  };
};
