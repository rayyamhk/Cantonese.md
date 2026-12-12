import { useEffect, useState } from 'react';
import { IconClock } from '@tabler/icons-react';
import { Typography } from '@/components/ui/Typography';
import { describeTime } from '@/features/jyutping/lib/ladderMessages';

type LadderClockProps = {
  startedAt: number; // When the ladder showed, as from Date.now
};

// How long the ladder has taken so far, moving on each second. As a timer, a
// screen reader reads it when asked, not each time it moves.
export const LadderClock = ({ startedAt }: LadderClockProps) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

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
