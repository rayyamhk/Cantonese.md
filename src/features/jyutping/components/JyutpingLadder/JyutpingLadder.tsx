import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useIdiomSummaries } from '@/features/idioms/hooks/useIdiomSummaries';
import { useAcceptedReadings } from '@/features/jyutping/hooks/useAcceptedReadings';
import { useCommonCharacters } from '@/features/jyutping/hooks/useCommonCharacters';
import { createLadderMap } from '@/features/jyutping/lib/jyutpingLadder';
import { phrasesFromIdioms } from '@/features/jyutping/lib/jyutpingPhrases';
import { LadderBoard } from './LadderBoard';

// 粵拼字梯. The readings, the idioms and the common characters arrive in the
// browser, so the page's HTML only holds a placeholder.
export const JyutpingLadder = () => {
  const acceptedReadings = useAcceptedReadings();
  const idiomSummaries = useIdiomSummaries();
  const commonCharacters = useCommonCharacters();
  const readings =
    acceptedReadings.state.status === 'ready'
      ? acceptedReadings.state.readings
      : undefined;
  const idioms =
    idiomSummaries.state.status === 'ready'
      ? idiomSummaries.state.summaries
      : undefined;
  const common =
    commonCharacters.state.status === 'ready'
      ? commonCharacters.state.characters
      : undefined;
  // Starts and targets come from the phrases. The explanations give familiar
  // characters to show a route with, and the common characters the rest.
  const map = useMemo(
    () =>
      readings &&
      idioms &&
      common &&
      createLadderMap(
        readings,
        phrasesFromIdioms(idioms),
        idioms.map(({ explanation }) => explanation),
        common,
      ),
    [readings, idioms, common],
  );
  const failed = [acceptedReadings, idiomSummaries, commonCharacters].flatMap(
    (loading) =>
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
