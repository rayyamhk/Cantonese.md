import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Section } from '@/components/Section';
import { LoadError } from '@/components/content/LoadError';
import { Board, BoardCard } from '@/components/features/jyutpingPractice/Board';
import { RoundBoard } from '@/components/features/jyutpingPractice/RoundBoard';
import { useRounds } from '@/hooks/useRounds';
import { createBestScore } from '@/lib/bestScore';
import { startRound } from '@/lib/jyutpingGame';
import { phrasesFromIdioms } from '@/lib/jyutpingPhrases';
import { cn } from '@/lib/utils';

const bestScoreStore = createBestScore('jyutping-best-score');

// A round of 粵拼練習. The idioms arrive in the browser, so the page's HTML only
// holds a placeholder and every visit gets its own round.
export const JyutpingPractice = ({ className }: { className?: string }) => {
  const rounds = useRounds({
    contentType: 'idioms',
    toPool: phrasesFromIdioms,
    startRound,
    bestScore: bestScoreStore,
  });

  return (
    <Section className={cn('pt-0 md:pt-0 lg:pt-0', className)}>
      {rounds.status === 'ready' ? (
        <RoundBoard
          key={rounds.roundKey}
          round={rounds.round}
          play={rounds.play}
          isNewBest={rounds.isNewBest}
          bestScore={rounds.bestScore}
          onRestart={rounds.restart}
          isFocusedOnStart={rounds.isFocusedOnStart}
        />
      ) : rounds.status === 'failed' ? (
        <BoardCard className="items-center justify-center gap-3 px-6 text-center">
          <LoadError />
          <Button
            variant="outline"
            onClick={rounds.retry}
            disabled={rounds.isRetrying}
            focusableWhenDisabled
          >
            再試
          </Button>
        </BoardCard>
      ) : (
        <Board>
          <Skeleton className="h-full rounded-4xl" />
        </Board>
      )}
    </Section>
  );
};
