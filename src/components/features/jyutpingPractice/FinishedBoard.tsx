import type { RefObject } from 'react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { RoundBestScore } from '@/components/features/games/BestScore';
import {
  RoundScore,
  RoundStatus,
} from '@/components/features/games/RoundScore';
import { BoardCard } from '@/components/features/jyutpingPractice/Board';
import { getScoreMessage, type Round } from '@/lib/jyutpingGame';
import { ROUND_LENGTH } from '@/lib/round';

type FinishedBoardProps = {
  round: Extract<Round, { phase: 'finished' }>;
  bestScore: number | null;
  isNewBest: boolean;
  onRestart: () => void;
  restartRef: RefObject<HTMLButtonElement | null>;
};

// The score of a round over, and a button to play another
export const FinishedBoard = ({
  round: { score, total, isCelebrated },
  bestScore,
  isNewBest,
  onRestart,
  restartRef,
}: FinishedBoardProps) => {
  const message = getScoreMessage(score, total);

  return (
    <>
      <RoundStatus
        verb="答啱"
        score={score}
        total={total}
        message={message}
        isNewBest={isNewBest}
      />
      <BoardCard className="relative items-center justify-center px-6 text-center">
        <RoundScore
          verb="答啱"
          score={score}
          total={total}
          isCelebrated={isCelebrated}
        />
        {/* Positioned, so that it shows above the confetti */}
        <div className="relative flex flex-col items-center gap-6">
          <Typography variant="h4" as="p">
            {message}
          </Typography>
          <RoundBestScore
            bestScore={bestScore}
            isNewBest={isNewBest}
            roundLength={ROUND_LENGTH}
          />
          <Button ref={restartRef} size="xl" onClick={onRestart}>
            再玩一次
          </Button>
        </div>
      </BoardCard>
    </>
  );
};
