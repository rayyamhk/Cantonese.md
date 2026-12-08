import { FeatBadge } from '@/components/features/games/FeatBadge';

export const formatBestScore = (score: number, roundLength: number) =>
  `最高分：${score}/${roundLength}`;

// The best score at the end of a round, and whether the round set it
export const RoundBestScore = ({
  bestScore,
  isNewBest,
  roundLength,
}: {
  bestScore: number | null;
  isNewBest: boolean;
  roundLength: number;
}) =>
  bestScore !== null && (
    <div className="flex items-center gap-2 text-sm">
      {isNewBest && <FeatBadge>新紀錄！</FeatBadge>}
      <span className="text-muted-foreground">
        {formatBestScore(bestScore, roundLength)}
      </span>
    </div>
  );
