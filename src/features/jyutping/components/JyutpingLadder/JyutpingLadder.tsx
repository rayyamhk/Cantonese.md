import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAcceptedReadings } from '@/features/jyutping/hooks/useAcceptedReadings';
import { createLadderMap } from '@/features/jyutping/lib/jyutpingLadder';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import { LadderBoard } from './LadderBoard';

// 粵拼Ladder. The readings arrive in the browser, so the page's HTML only holds a
// placeholder.
export const JyutpingLadder = () => {
  const { state, retry } = useAcceptedReadings();
  const readings = state.status === 'ready' ? state.readings : undefined;
  const map = useMemo(
    () => readings && createLadderMap(readings, ladderSyllables),
    [readings],
  );

  return (
    <Section>
      {map && readings ? (
        <LadderBoard map={map} readings={readings} />
      ) : state.status === 'failed' ? (
        <Card className="mx-auto max-w-md items-center gap-3 px-6 text-center">
          <LoadFailure
            retry={() => void retry()}
            isRetrying={state.isRetrying}
          />
        </Card>
      ) : (
        <Skeleton className="mx-auto h-96 max-w-md rounded-4xl" />
      )}
    </Section>
  );
};
