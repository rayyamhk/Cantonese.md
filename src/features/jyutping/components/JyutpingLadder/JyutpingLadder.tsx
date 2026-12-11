import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useIdiomSummaries } from '@/features/idioms/hooks/useIdiomSummaries';
import { useAcceptedReadings } from '@/features/jyutping/hooks/useAcceptedReadings';
import { createLadderMap } from '@/features/jyutping/lib/jyutpingLadder';
import { phrasesFromIdioms } from '@/features/jyutping/lib/jyutpingPhrases';
import { LadderBoard } from './LadderBoard';

// 粵拼字梯. The readings and the idioms arrive in the browser, so the page's
// HTML only holds a placeholder.
export const JyutpingLadder = () => {
  const acceptedReadings = useAcceptedReadings();
  const idiomSummaries = useIdiomSummaries();
  const readings =
    acceptedReadings.state.status === 'ready'
      ? acceptedReadings.state.readings
      : undefined;
  const idioms =
    idiomSummaries.state.status === 'ready'
      ? idiomSummaries.state.summaries
      : undefined;
  // Starts and targets come from the phrases, and the explanations give
  // familiar characters to show a route with
  const map = useMemo(
    () =>
      readings &&
      idioms &&
      createLadderMap(
        readings,
        phrasesFromIdioms(idioms),
        idioms.map(({ explanation }) => explanation),
      ),
    [readings, idioms],
  );
  const failed = [acceptedReadings, idiomSummaries].flatMap((loading) =>
    loading.state.status === 'failed'
      ? [{ retry: loading.retry, isRetrying: loading.state.isRetrying }]
      : [],
  );

  return (
    <Section>
      {map && readings ? (
        <LadderBoard map={map} readings={readings} />
      ) : failed.length > 0 ? (
        <Card className="mx-auto max-w-md items-center gap-3 px-6 text-center">
          <LoadFailure
            retry={() => failed.forEach(({ retry }) => void retry())}
            isRetrying={failed.some(({ isRetrying }) => isRetrying)}
          />
        </Card>
      ) : (
        <Skeleton className="mx-auto h-96 max-w-md rounded-4xl" />
      )}
    </Section>
  );
};
