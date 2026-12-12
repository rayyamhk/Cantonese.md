import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDataFile } from '@/features/jyutping/hooks/useDataFile';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { createLadderMap } from '@/features/jyutping/lib/jyutpingLadder';
import type { LadderSchedule } from '@/features/jyutping/lib/ladderSchedule';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import { dataAddresses } from '@/lib/addresses';
import { DailyLadder } from './DailyLadder';

// 粵拼Ladder. The readings and the schedule arrive in the browser, so the
// page's HTML only holds a placeholder.
export const JyutpingLadder = () => {
  const accepted = useDataFile<AcceptedReadings>(
    dataAddresses.acceptedReadings,
  );
  const scheduled = useDataFile<LadderSchedule>(dataAddresses.ladderSchedule);
  const readings =
    accepted.state.status === 'ready' ? accepted.state.data : undefined;
  const schedule =
    scheduled.state.status === 'ready' ? scheduled.state.data : undefined;
  const map = useMemo(
    () => readings && createLadderMap(readings, ladderSyllables),
    [readings],
  );
  const failures = [accepted.state, scheduled.state].filter(
    (state) => state.status === 'failed',
  );

  return (
    <Section>
      {map && readings && schedule ? (
        <DailyLadder map={map} readings={readings} schedule={schedule} />
      ) : failures.length > 0 ? (
        <Card className="mx-auto max-w-md items-center gap-3 px-6 text-center">
          <LoadFailure
            // Each tries again only where it failed
            retry={() => {
              void accepted.retry();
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
