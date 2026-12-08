import { useMemo, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Section } from '@/components/Section';
import { LoadError } from '@/components/content/LoadError';
import { Board, BoardCard } from '@/components/features/jyutpingPractice/Board';
import { RoundBoard } from '@/components/features/jyutpingPractice/RoundBoard';
import { useEntrySummaries } from '@/hooks/useEntrySummaries';
import { ROUND_LENGTH } from '@/lib/jyutpingGame';
import { createBestScore } from '@/lib/bestScore';
import { phrasesFromIdioms } from '@/lib/jyutpingPhrases';
import { cn } from '@/lib/utils';

const bestScoreStore = createBestScore({
  key: 'jyutping-best-score',
  roundLength: ROUND_LENGTH,
});

// A round of 粵拼練習. The idioms arrive in the browser, so the page's HTML only
// holds a placeholder and every visit gets its own round.
export const JyutpingPractice = ({ className }: { className?: string }) => {
  const { state, retry } = useEntrySummaries('idioms');
  const phrases = useMemo(
    () => (state.status === 'ready' ? phrasesFromIdioms(state.summaries) : []),
    [state],
  );
  const [roundNumber, setRoundNumber] = useState(0);
  // The button that had the focus is gone once the idioms arrive
  const [hasRetried, setHasRetried] = useState(false);
  // The server has no storage, so the page's HTML has no best score
  const bestScore = useSyncExternalStore(
    bestScoreStore.subscribe,
    bestScoreStore.read,
    () => null,
  );

  return (
    <Section className={cn('pt-0 md:pt-0 lg:pt-0', className)}>
      {state.status === 'ready' ? (
        // A new key starts a new round, with nothing kept from the last one
        <RoundBoard
          key={roundNumber}
          phrases={phrases}
          bestScore={bestScore}
          saveScore={bestScoreStore.save}
          onRestart={() => setRoundNumber((number) => number + 1)}
          // Only a round the reader asked for takes the focus, not the first one
          isFocusedOnStart={roundNumber > 0 || hasRetried}
        />
      ) : state.status === 'failed' ? (
        <BoardCard className="items-center justify-center gap-3 px-6 text-center">
          <LoadError />
          <Button
            variant="outline"
            onClick={() => {
              setHasRetried(true);
              void retry();
            }}
            disabled={state.isRetrying}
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
