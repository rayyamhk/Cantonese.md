import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { createLadderMap } from '@/features/jyutping/lib/ladderMap';
import type { LadderSchedule } from '@/features/jyutping/lib/ladderSchedule';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from '@/lib/dataFile';
import { DailyLadder } from './DailyLadder';

// 粵拼Ladder. The syllable dictionary and the schedule arrive in the browser,
// so the page's HTML only holds a placeholder.
export const JyutpingLadder = () => {
  const loaded = useDataFile<SyllableDictionary>(dataAddresses.syllables);
  const scheduled = useDataFile<LadderSchedule>(dataAddresses.ladderSchedule);
  const indexed = useMemo(() => {
    if (loaded.state.status !== 'ready') {
      return undefined;
    }
    const { readings, shownCharacters } = indexSyllables(loaded.state.data);
    return { readings, map: createLadderMap(readings, shownCharacters) };
  }, [loaded.state]);
  const schedule =
    scheduled.state.status === 'ready' ? scheduled.state.data : undefined;
  const failures = [loaded.state, scheduled.state].filter(
    (state) => state.status === 'failed',
  );

  return (
    <Section>
      {indexed && schedule ? (
        <DailyLadder
          map={indexed.map}
          readings={indexed.readings}
          schedule={schedule}
        />
      ) : failures.length > 0 ? (
        <Card className="mx-auto max-w-md items-center gap-3 px-6 text-center">
          <LoadFailure
            // Each tries again only where it failed
            retry={() => {
              void loaded.retry();
              void scheduled.retry();
            }}
            isRetrying={failures.some((state) => state.isRetrying)}
          />
        </Card>
      ) : (
        <Skeleton className="mx-auto h-96 max-w-md rounded-4xl" />
      )}
    </Section>
  );
};
