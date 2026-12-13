import { useMemo } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Skeleton } from '@/components/ui/Skeleton';
import { RoundSwitch } from '@/features/games/components/RoundSwitch';
import { useRounds } from '@/features/games/hooks/useRounds';
import { useIdiomSummaries } from '@/features/idioms/hooks/useIdiomSummaries';
import { phraseId, startRound } from '@/features/jyutping/lib/jyutpingGame';
import { phrasesFromIdioms } from '@/features/jyutping/lib/jyutpingPhrases';
import { Board, BoardCard } from './Board';
import { RoundBoard } from './RoundBoard';

// A round of 粵拼練習. The idioms arrive in the browser, so the page's HTML only
// holds a placeholder and every visit gets its own round.
export const JyutpingPractice = () => {
  const { state, retry } = useIdiomSummaries();
  const idioms = state.status === 'ready' ? state.summaries : undefined;
  // Made again only when other idioms arrive, not as the reader types
  const phrases = useMemo(() => idioms && phrasesFromIdioms(idioms), [idioms]);
  const rounds = useRounds({
    items: phrases,
    failure:
      state.status === 'failed'
        ? { isRetrying: state.isRetrying, retry: () => void retry() }
        : null,
    startRound,
    bestScoreKey: 'jyutping-best-score',
    mistakeBank: {
      key: 'jyutping-mistakes',
      idOf: phraseId,
      itemOf: (phrase) => phrase,
    },
  });

  return (
    <Section className="space-y-4">
      <RoundSwitch rounds={rounds} />
      {rounds.status === 'ready' ? (
        <RoundBoard key={rounds.roundKey} rounds={rounds} />
      ) : rounds.status === 'failed' ? (
        <BoardCard className="items-center justify-center gap-3 px-6 text-center">
          <LoadFailure retry={rounds.retry} isRetrying={rounds.isRetrying} />
        </BoardCard>
      ) : (
        <Board>
          <Skeleton className="h-full rounded-4xl" />
        </Board>
      )}
    </Section>
  );
};
