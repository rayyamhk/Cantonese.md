import type { ReactNode, Ref } from 'react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { RoundBestScore } from '@/features/games/components/BestScore';
import type { ReadyRounds } from '@/features/games/hooks/useRounds';
import { getBankMessage } from '@/features/games/lib/mistakeMessages';
import { ROUND_LENGTH, type Round } from '@/features/games/lib/round';
import { RoundScore, RoundStatus } from './RoundScore';

type AnyRound = Round<unknown, unknown, unknown>;

type RoundEndProps<R extends AnyRound> = {
  message: string; // The game's own, for the score
  restartRef?: Ref<HTMLButtonElement>; // The button, whichever it is
  // Where the game puts the score, and what follows it
  children: (parts: { score: ReactNode; summary: ReactNode }) => ReactNode;
} & (
  | { rounds: ReadyRounds<R>; warmUp?: never }
  // A warm-up is not one of the rounds: its score, and what starts the practice
  | {
      warmUp: {
        round: Extract<AnyRound, { phase: 'finished' }>;
        startPractice: () => void;
      };
      rounds?: never;
    }
);

// The end of a round in every game: the score, with confetti for a good one,
// the game's message, the best score and a button to play another. A round of
// the mistake bank is about what is left in the bank, not its score: it has no
// best score, and confetti is for emptying the bank, which leaves no more to
// play. A warm-up has neither a best score nor a bank, and leads on to the
// practice. A screen reader hears all of it at once.
export const RoundEnd = <R extends AnyRound>({
  rounds,
  warmUp,
  message: scoreMessage,
  restartRef,
  children,
}: RoundEndProps<R>) => {
  const round: AnyRound = warmUp ? warmUp.round : rounds.round;
  // There is no end to show while the round is on
  if (round.phase !== 'finished') {
    return null;
  }

  const { score, total, isCelebrated } = round;
  // How many the bank still holds, in a round of it
  const mistakeCount = rounds?.kind === 'mistakes' ? rounds.mistakeCount : null;
  const isBankEmpty = mistakeCount === 0;
  const message =
    mistakeCount === null ? scoreMessage : getBankMessage(mistakeCount);
  const isNewBest = rounds?.isNewBest ?? false;
  const button = warmUp
    ? { label: '開始練習', onClick: warmUp.startPractice }
    : isBankEmpty
      ? { label: '全部題目', onClick: () => rounds.switchTo('all') }
      : { label: '再玩一次', onClick: rounds.restart };

  return (
    <>
      <RoundStatus
        score={score}
        total={total}
        message={message}
        isNewBest={isNewBest}
      />
      {children({
        score: (
          <RoundScore
            score={score}
            total={total}
            isCelebrated={mistakeCount === null ? isCelebrated : isBankEmpty}
          />
        ),
        summary: (
          // Positioned, so that it shows above confetti in the same card
          <div className="relative flex flex-col items-center gap-6 text-center">
            <Typography variant="h4" as="p">
              {message}
            </Typography>
            {rounds && (
              <RoundBestScore
                bestScore={mistakeCount === null ? rounds.bestScore : null}
                isNewBest={isNewBest}
                roundLength={ROUND_LENGTH}
              />
            )}
            <Button ref={restartRef} size="xl" onClick={button.onClick}>
              {button.label}
            </Button>
          </div>
        ),
      })}
    </>
  );
};
