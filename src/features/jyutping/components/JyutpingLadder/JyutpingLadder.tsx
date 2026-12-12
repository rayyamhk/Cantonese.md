import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAcceptedReadings } from '@/features/jyutping/hooks/useAcceptedReadings';
import { useLadderSchedule } from '@/features/jyutping/hooks/useLadderSchedule';
import { createLadderMap } from '@/features/jyutping/lib/jyutpingLadder';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import { DailyLadder } from './DailyLadder';

// 粵拼Ladder. The readings and the schedule arrive in the browser, so the
// page's HTML only holds a placeholder.
export const JyutpingLadder = () => {
  const accepted = useAcceptedReadings();
  const scheduled = useLadderSchedule();
  const readings =
    accepted.state.status === 'ready' ? accepted.state.readings : undefined;
  const schedule =
    scheduled.state.status === 'ready' ? scheduled.state.schedule : undefined;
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
