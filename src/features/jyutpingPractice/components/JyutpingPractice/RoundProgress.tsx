import { StreakBadge } from '@/features/games/components/FeatBadge';
import { ProgressRow } from '@/features/games/components/ProgressRow';

type RoundProgressProps = {
  streak: number;
  number: number;
  total: number;
  answeredCount: number;
  score: number;
};

// How far the round has got: the streak in the corner of the board, then the
// question, a bar and the score. The best score waits for the end of the
// round, so that the board shows one score at a time.
export const RoundProgress = ({
  streak,
  number,
  total,
  answeredCount,
  score,
}: RoundProgressProps) => (
  <>
    {/* In the corner, above the rest even when the board is full */}
    <StreakBadge
      streak={streak}
      className="absolute top-2 right-3 md:right-5"
    />
    <ProgressRow
      number={number}
      total={total}
      answeredCount={answeredCount}
      score={score}
      scoreLabel="答啱"
    />
  </>
);
