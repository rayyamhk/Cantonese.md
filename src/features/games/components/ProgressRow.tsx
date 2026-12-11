import { Typography } from '@/components/ui/Typography';
import { ProgressBar } from './ProgressBar';

type ProgressRowProps = {
  number: number; // Of the question on the board
  total: number;
  answeredCount: number;
  score: number;
  scoreLabel: string; // Before the score, such as 估中 or 答啱
};

// How far a round has got: the question, a bar, then the score
export const ProgressRow = ({
  number,
  total,
  answeredCount,
  score,
  scoreLabel,
}: ProgressRowProps) => (
  <Typography
    variant="muted"
    as="div"
    className="flex w-full items-center gap-3 text-sm"
  >
    <span className="shrink-0">
      第 {number}/{total} 題
    </span>
    <ProgressBar answeredCount={answeredCount} total={total} />
    <span className="shrink-0">
      {scoreLabel} {score} 題
    </span>
  </Typography>
);
