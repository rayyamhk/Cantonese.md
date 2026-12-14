import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { buildWordleDictionaryFromSyllables } from '@/features/jyutping/lib/jyutpingWordle';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';
import type { WordleSchedule } from '@/features/jyutping/lib/wordleSchedule';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from '@/lib/dataFile';
import { DailyWordle } from './DailyWordle';

// 粵拼Wordle. The syllable dictionary and the schedule arrive in the browser,
// so the page's HTML only holds a placeholder.
export const JyutpingWordle = () => {
  const loaded = useDataFile<SyllableDictionary>(dataAddresses.syllables);
  const scheduled = useDataFile<WordleSchedule>(dataAddresses.wordleSchedule);
  const syllables =
    loaded.state.status === 'ready' ? loaded.state.data : undefined;
  const schedule =
    scheduled.state.status === 'ready' ? scheduled.state.data : undefined;
  const dictionary = useMemo(
    () => syllables && buildWordleDictionaryFromSyllables(syllables),
    [syllables],
  );
  const failures = [loaded.state, scheduled.state].filter(
    (state) => state.status === 'failed',
  );

  return (
    <Section>
      {dictionary && schedule ? (
        <DailyWordle dictionary={dictionary} schedule={schedule} />
      ) : failures.length > 0 ? (
        <Card className="mx-auto max-w-md items-center gap-3 px-6 text-center">
          <LoadFailure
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
