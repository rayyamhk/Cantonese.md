import { useMemo, useState } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Skeleton } from '@/components/ui/Skeleton';
import { RoundSwitch } from '@/features/games/components/RoundSwitch';
import { useRounds, type RoundKind } from '@/features/games/hooks/useRounds';
import { useIdiomSummaries } from '@/features/idioms/hooks/useIdiomSummaries';
import { phraseId, startRound } from '@/features/jyutping/lib/jyutpingGame';
import { phrasesFromIdioms } from '@/features/jyutping/lib/jyutpingPhrases';
import { Board, BoardCard } from './Board';
import { RoundBoard } from './RoundBoard';
import { WarmUpBoard } from './WarmUpBoard';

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
  // Numbers the warm-up under way, so that each starts afresh
  const [warmUpKey, setWarmUpKey] = useState<number | null>(null);
  const startWarmUp = () => setWarmUpKey((key) => (key ?? 0) + 1);
  // The round dropped for the warm-up does not come back
  const leaveFor = (kind: RoundKind) => {
    setWarmUpKey(null);
    if (rounds.status === 'ready') {
      if (kind === rounds.kind) {
        rounds.restart();
      } else {
        rounds.switchTo(kind);
      }
    }
  };

  return (
    <Section className="space-y-4">
      <RoundSwitch
        rounds={rounds}
        warmUp={{ isOn: warmUpKey !== null, start: startWarmUp, leaveFor }}
      />
      {warmUpKey !== null ? (
        <WarmUpBoard
          key={warmUpKey}
          restart={startWarmUp}
          startPractice={() => leaveFor('all')}
        />
      ) : rounds.status === 'ready' ? (
        <RoundBoard key={rounds.roundKey} rounds={rounds} />
      ) : rounds.status === 'failed' ? (
        <BoardCard className="items-center justify-center gap-3 px-6 text-center">
          <LoadFailure retry={rounds.retry} isRetrying={rounds.isRetrying} />
        </BoardCard>
      ) : (
        <Board>
          <Skeleton className="flex-1 rounded-4xl" />
        </Board>
      )}
    </Section>
  );
};
