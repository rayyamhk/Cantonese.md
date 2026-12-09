import type { RefObject } from 'react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { RoundBestScore } from '@/components/features/games/BestScore';
import { Confetti } from '@/components/features/games/Confetti';
import { Status } from '@/components/features/games/Status';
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
      <Status>
        {`你答啱咗 ${score}/${total} 題。${message}${isNewBest ? '新紀錄！' : ''}`}
      </Status>
      <BoardCard className="relative items-center justify-center px-6 text-center">
        {isCelebrated && <Confetti />}
        {/* Positioned, so that all of it shows above the confetti */}
        <div className="relative flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-1">
            <Typography className="text-muted-foreground">你答啱咗</Typography>
            <Typography as="p" className="text-5xl font-bold md:text-6xl">
              {score}/{total}
            </Typography>
            <Typography className="text-muted-foreground">題</Typography>
          </div>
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
