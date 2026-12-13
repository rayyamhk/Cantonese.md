import type { ReactNode, Ref } from 'react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { RoundBestScore } from '@/features/games/components/BestScore';
import { getBankMessage } from '@/features/games/lib/mistakeMessages';
import { ROUND_LENGTH } from '@/features/games/lib/round';
import { RoundScore, RoundStatus } from './RoundScore';

type RoundEndProps = {
  // What the reader did to score: 答啱
  verb: string;
  round: { score: number; total: number; isCelebrated: boolean };
  message: string;
  bestScore: number | null;
  isNewBest: boolean;
  restart: () => void;
  restartLabel?: string; // What the button says, for another kind of round
  restartRef?: Ref<HTMLButtonElement>; // The button, whichever it is
  // For a round of the mistake bank: how many it still holds, and what starts a
  // round of every question
  mistakes?: { count: number; playAll: () => void } | null;
  // Where the game puts the score, and what follows it
  children: (parts: { score: ReactNode; summary: ReactNode }) => ReactNode;
};

// The end of a round in every game: the score, with confetti for a good one,
// the game's message, the best score and a button to play another. A round of
// the mistake bank is about what is left in the bank, not its score: it has no
// best score, and confetti is for emptying the bank, which leaves no more to
// play. A screen reader hears all of it at once.
export const RoundEnd = ({
  verb,
  round: { score, total, isCelebrated },
  message: scoreMessage,
  bestScore,
  isNewBest,
  restart,
  restartLabel = '再玩一次',
  restartRef,
  mistakes,
  children,
}: RoundEndProps) => {
  const isBankEmpty = mistakes?.count === 0;
  const message = mistakes ? getBankMessage(mistakes.count) : scoreMessage;

  return (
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
            isCelebrated={mistakes ? isBankEmpty : isCelebrated}
          />
        ),
        summary: (
          // Positioned, so that it shows above confetti in the same card
          <div className="relative flex flex-col items-center gap-6 text-center">
            <Typography variant="h4" as="p">
              {message}
            </Typography>
            <RoundBestScore
              bestScore={mistakes ? null : bestScore}
              isNewBest={isNewBest}
              roundLength={ROUND_LENGTH}
            />
            <Button
              ref={restartRef}
              size="xl"
              onClick={mistakes && isBankEmpty ? mistakes.playAll : restart}
            >
              {isBankEmpty ? '全部題目' : restartLabel}
            </Button>
          </div>
        ),
      })}
    </>
  );
};
