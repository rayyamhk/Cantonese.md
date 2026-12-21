import { Button } from '@/components/ui/Button';
import { RoundEnd } from '@/features/games/components/RoundEnd';
import type { AssistSwitch } from '@/features/jyutping/hooks/useAssistSwitch';
import { useBoardFocus } from '@/features/jyutpingPractice/hooks/useBoardFocus';
import { useWarmUp } from '@/features/jyutpingPractice/hooks/useWarmUp';
import { teachingOf } from '@/features/jyutpingPractice/lib/warmUp';
import { BoardCard } from './Board';
import { QuestionBoard } from './QuestionBoard';

type WarmUpBoardProps = {
  restart: () => void;
  startPractice: () => void; // Goes on to a round of every phrase
  assist: AssistSwitch;
};

// A warm-up, from its first surname to its score. It is for trying things out,
// so it keeps its round to itself: no best score, and nothing in the mistake
// bank. The reader asked for it, so it takes the focus.
export const WarmUpBoard = ({
  restart,
  startPractice,
  assist,
}: WarmUpBoardProps) => {
  const { round, play } = useWarmUp();
  const focus = useBoardFocus(true);

  if (round.phase === 'finished') {
    return (
      <RoundEnd
        verb="答啱"
        round={round}
        message="熱身完成！"
        bestScore={null}
        isNewBest={false}
        restart={startPractice}
        restartLabel="開始練習"
        restartRef={focus.restartRef}
      >
        {({ score, summary }) => (
          <BoardCard
            isTall
            className="relative items-center justify-center px-6 text-center"
          >
            {score}
            {summary}
            {/* Positioned, so that it shows above the confetti */}
            <Button variant="outline" onClick={restart} className="relative">
              再熱身
            </Button>
          </BoardCard>
        )}
      </RoundEnd>
    );
  }

  return (
    <QuestionBoard
      round={round}
      play={play}
      focus={focus}
      assist={assist}
      teaching={teachingOf(round.question)}
    />
  );
};
