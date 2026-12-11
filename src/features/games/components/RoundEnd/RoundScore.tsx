import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import { Status } from '@/features/games/components/Status';

type RoundScoreProps = {
  // What the reader did to score: 估中 or 答啱
  verb: string;
  score: number;
  total: number;
  isCelebrated: boolean;
};

// The score of a round over, with confetti for a good one. The confetti fills
// the nearest positioned card around it.
export const RoundScore = ({
  verb,
  score,
  total,
  isCelebrated,
}: RoundScoreProps) => (
  <>
    {isCelebrated && <Confetti />}
    {/* Positioned, so that the score shows above the confetti */}
    <div className="relative flex flex-col items-center gap-1">
      <Typography className="text-muted-foreground">你{verb}咗</Typography>
      <Typography as="p" className="text-5xl font-bold md:text-6xl">
        {score}/{total}
      </Typography>
      <Typography className="text-muted-foreground">題</Typography>
    </div>
  </>
);

type RoundStatusProps = Omit<RoundScoreProps, 'isCelebrated'> & {
  message: string;
  isNewBest: boolean;
};

// What a screen reader hears once a round is over
export const RoundStatus = ({
  verb,
  score,
  total,
  message,
  isNewBest,
}: RoundStatusProps) => (
  <Status>
    {`你${verb}咗 ${score}/${total} 題。${message}${isNewBest ? '新紀錄！' : ''}`}
  </Status>
);
