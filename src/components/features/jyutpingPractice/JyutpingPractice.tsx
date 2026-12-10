import { Board, BoardCard } from '@/components/features/jyutpingPractice/Board';
import { RoundBoard } from '@/components/features/jyutpingPractice/RoundBoard';
import { LoadFailure } from '@/features/entries/LoadFailure';
import { useRounds } from '@/features/games/useRounds';
import { startRound } from '@/lib/games/jyutpingGame';
import { phrasesFromIdioms } from '@/lib/games/jyutpingPhrases';
import { Section } from '@/shared/layout/Section';
import { cn } from '@/shared/lib/utils';
import { Skeleton } from '@/shared/ui/Skeleton';

// A round of 粵拼練習. The idioms arrive in the browser, so the page's HTML only
// holds a placeholder and every visit gets its own round.
export const JyutpingPractice = ({ className }: { className?: string }) => {
  const rounds = useRounds({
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
