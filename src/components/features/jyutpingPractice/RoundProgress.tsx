import { formatBestScore } from '@/components/features/games/BestScore';
import { StreakBadge } from '@/components/features/games/FeatBadge';
import { ProgressBar } from '@/components/features/games/ProgressBar';
import { ROUND_LENGTH } from '@/lib/jyutpingGame';

type RoundProgressProps = {
  bestScore: number | null;
  streak: number;
  number: number;
  total: number;
  answeredCount: number;
  score: number;
};

// How far the round has got: the best score and the streak in the corners of
// the board, then the question, a bar and the score
export const RoundProgress = ({
  bestScore,
  streak,
  number,
  total,
  answeredCount,
  score,
}: RoundProgressProps) => (
  <>
    {/* In the corners, above the rest even when the board is full */}
    {bestScore !== null && (
      <span className="text-muted-foreground absolute top-2.5 left-4 text-xs md:left-6">
        {formatBestScore(bestScore, ROUND_LENGTH)}
      </span>
    )}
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
