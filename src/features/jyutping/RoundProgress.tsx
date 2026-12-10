import { StreakBadge } from '@/features/games/components/FeatBadge';
import { ProgressBar } from '@/features/games/components/ProgressBar';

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
    <div className="text-muted-foreground flex w-full items-center gap-3 text-sm">
      <span className="shrink-0">
        第 {number}/{total} 題
      </span>
      <ProgressBar answeredCount={answeredCount} total={total} />
      <span className="shrink-0">答啱 {score} 題</span>
    </div>
  </>
);
