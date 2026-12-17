import { IconClock } from '@tabler/icons-react';
import { Typography } from '@/components/ui/Typography';
import { useNow } from '@/features/games/hooks/useNow';
import { describeTime } from '@/features/jyutpingLadder/lib/ladderMessages';

type LadderClockProps = {
  startedAt: number; // When the ladder showed, as from Date.now
};

// How long the ladder has taken so far, moving on each second. As a timer, a
// screen reader reads it when asked, not each time it moves.
export const LadderClock = ({ startedAt }: LadderClockProps) => {
  const now = useNow();

  return (
    <Typography
      variant="muted"
      role="timer"
      aria-label="時間"
      className="flex items-center justify-center gap-1 tabular-nums"
    >
      <IconClock aria-hidden className="size-4" />
      {describeTime(now - startedAt)}
    </Typography>
  );
};
