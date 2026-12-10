import { LoadFailure } from '@/components/content/LoadFailure';
import { Board, BoardCard } from '@/components/features/jyutpingPractice/Board';
import { RoundBoard } from '@/components/features/jyutpingPractice/RoundBoard';
import { Section } from '@/components/Section';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRounds } from '@/hooks/useRounds';
import { dataAddresses } from '@/lib/addresses';
import { startRound } from '@/lib/games/jyutpingGame';
import { phrasesFromIdioms } from '@/lib/games/jyutpingPhrases';
import { cn } from '@/lib/utils';

// A round of 粵拼練習. The idioms arrive in the browser, so the page's HTML only
// holds a placeholder and every visit gets its own round.
export const JyutpingPractice = ({ className }: { className?: string }) => {
  const rounds = useRounds({
    summariesAddress: dataAddresses.entrySummaries('idioms'),
    toPool: phrasesFromIdioms,
    startRound,
    bestScoreKey: 'jyutping-best-score',
  });

  return (
    <Section className={cn('pt-0 md:pt-0 lg:pt-0', className)}>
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
