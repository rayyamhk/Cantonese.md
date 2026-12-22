import { RoundEnd } from '@/features/games/components/RoundEnd';
import type { ReadyRounds } from '@/features/games/hooks/useRounds';
import type { AssistSwitch } from '@/features/jyutping/hooks/useAssistSwitch';
import { useBoardFocus } from '@/features/jyutpingPractice/hooks/useBoardFocus';
import {
  getScoreMessage,
  playPractice,
  type Round,
} from '@/features/jyutpingPractice/lib/jyutpingGame';
import { BoardCard } from './Board';
import { QuestionBoard } from './QuestionBoard';

// A round, from its first phrase to its score
export const RoundBoard = ({
  rounds,
  isFocusedOnStart,
  assist,
}: {
  rounds: ReadyRounds<Round>;
  isFocusedOnStart: boolean;
  assist: AssistSwitch;
}) => {
  const {
    round,
    play,
    isNewBest,
    bestScore,
    restart,
    kind,
    switchTo,
    mistakeCount,
    mistakeNote,
  } = rounds;
  const isOfMistakes = kind === 'mistakes';
  const focus = useBoardFocus(isFocusedOnStart);

  if (round.phase === 'finished') {
    return (
      <RoundEnd
        verb="答啱"
        round={round}
        message={getScoreMessage(
          round.score,
          round.total,
          round.rightSyllables,
        )}
        bestScore={bestScore}
        isNewBest={isNewBest}
        restart={restart}
        restartRef={focus.restartRef}
        mistakes={
          isOfMistakes
            ? { count: mistakeCount, playAll: () => switchTo('all') }
            : null
        }
      >
        {({ score, summary }) => (
          <BoardCard className="relative items-center justify-center px-6 text-center">
            {score}
            {summary}
          </BoardCard>
        )}
      </RoundEnd>
    );
  }

  return (
    <QuestionBoard
      round={round}
      play={(action) => play((latest) => playPractice(latest, action))}
      focus={focus}
      assist={assist}
      note={mistakeNote}
    />
  );
};
