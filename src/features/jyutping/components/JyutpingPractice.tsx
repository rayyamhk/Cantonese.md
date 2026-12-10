import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRounds } from '@/features/games/hooks/useRounds';
import { startRound } from '@/features/jyutping/lib/jyutpingGame';
import { phrasesFromIdioms } from '@/features/jyutping/lib/jyutpingPhrases';
import { cn } from '@/lib/utils';
import { Board, BoardCard } from './Board';
import { RoundBoard } from './RoundBoard';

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
