import type { ReactNode, Ref } from 'react';
import { RoundBestScore } from '@/components/features/games/BestScore';
import {
  RoundScore,
  RoundStatus,
} from '@/components/features/games/RoundScore';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { ROUND_LENGTH } from '@/lib/games/round';

type RoundEndProps = {
  // What the reader did to score: 估中 or 答啱
  verb: string;
  round: { score: number; total: number; isCelebrated: boolean };
  message: string;
  bestScore: number | null;
  isNewBest: boolean;
  restart: () => void;
  restartRef?: Ref<HTMLButtonElement>;
  // Where the game puts the score, and what follows it
  children: (parts: { score: ReactNode; summary: ReactNode }) => ReactNode;
};

// The end of a round in every game: the score, with confetti for a good one,
// the game's message, the best score and a button to play another. A screen
// reader hears all of it at once.
export const RoundEnd = ({
  verb,
  round: { score, total, isCelebrated },
  message,
  bestScore,
  isNewBest,
  restart,
  restartRef,
  children,
}: RoundEndProps) => (
  <>
    <RoundStatus
      verb={verb}
      score={score}
      total={total}
      message={message}
      isNewBest={isNewBest}
    />
    {children({
      score: (
        <RoundScore
          verb={verb}
          score={score}
          total={total}
          isCelebrated={isCelebrated}
        />
      ),
      summary: (
        // Positioned, so that it shows above confetti in the same card
        <div className="relative flex flex-col items-center gap-6 text-center">
          <Typography variant="h4" as="p">
            {message}
          </Typography>
          <RoundBestScore
            bestScore={bestScore}
            isNewBest={isNewBest}
            roundLength={ROUND_LENGTH}
          />
          <Button ref={restartRef} size="xl" onClick={restart}>
            再玩一次
          </Button>
        </div>
      ),
    })}
  </>
);
