import { useMemo, useState } from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Skeleton } from '@/components/ui/Skeleton';
import { RoundSwitch } from '@/features/games/components/RoundSwitch';
import { useRounds, type RoundKind } from '@/features/games/hooks/useRounds';
import { useIdiomSummaries } from '@/features/idioms/hooks/useIdiomSummaries';
import { useAssistSwitch } from '@/features/jyutping/hooks/useAssistSwitch';
import {
  phraseId,
  startRound,
} from '@/features/jyutpingPractice/lib/jyutpingGame';
import { phrasesFromIdioms } from '@/features/jyutpingPractice/lib/jyutpingPhrases';
import { Board, BoardCard } from './Board';
import { RoundBoard } from './RoundBoard';
import { storageKeys } from './storageKeys';
import { WarmUpBoard } from './WarmUpBoard';
import { WarmUpOffer } from './WarmUpOffer';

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
    bestScoreKey: storageKeys.bestScore,
    mistakeBank: {
      key: storageKeys.mistakes,
      idOf: phraseId,
      itemOf: (phrase) => phrase,
    },
  });
  // Numbers the warm-up under way, so that each starts afresh
  const [warmUpKey, setWarmUpKey] = useState<number | null>(null);
  const startWarmUp = () => setWarmUpKey((key) => (key ?? 0) + 1);
  // Chosen over a warm-up on a first visit, so the round on takes the focus
  const [isChosen, setIsChosen] = useState(false);
  // The same for the warm-up and every round. Here, not in each board, which
  // starts anew with each round: where storage is blocked, only this keeps the
  // reader's choice from one round to the next.
  const assist = useAssistSwitch();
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
      <WarmUpOffer
        startWarmUp={startWarmUp}
        startPractice={() => setIsChosen(true)}
      />
      <RoundSwitch
        rounds={rounds}
        warmUp={{ isOn: warmUpKey !== null, start: startWarmUp, leaveFor }}
      />
      {warmUpKey !== null ? (
        <WarmUpBoard
          key={warmUpKey}
          restart={startWarmUp}
          startPractice={() => leaveFor('all')}
          assist={assist}
        />
      ) : rounds.status === 'ready' ? (
        <RoundBoard
          // Put on the board again once chosen, as it takes the focus then only
          key={`${rounds.roundKey} ${isChosen}`}
          rounds={rounds}
          isFocusedOnStart={rounds.isFocusedOnStart || isChosen}
          assist={assist}
        />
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
