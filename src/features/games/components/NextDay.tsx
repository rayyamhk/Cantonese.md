import { IconArrowRight } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { useNow } from '@/features/games/hooks/useNow';
import { describeCountdown } from '@/features/games/lib/dailySchedule';
import { getDay, getDayEnd } from '@/lib/hongKongDay';

type NextDayProps = {
  day: string; // The day of the puzzle that is over
  readyMessage: string; // Shown once Hong Kong midnight has passed
  onNewDay: () => void;
};

// Once a daily puzzle is over: how long until the next, then a button that
// starts it. The button shows at once where the puzzle outlasted its own day.
export const NextDay = ({ day, readyMessage, onNewDay }: NextDayProps) => {
  const now = useNow();
  const isOut = getDay(now) !== day;

  return (
    <div className="flex flex-col items-center gap-3">
      {!isOut && (
        <Typography className="tabular-nums">
          {describeCountdown(getDayEnd(day) - now)}
        </Typography>
      )}
      {/* Always here, so that a screen reader says when the new puzzle is out */}
      <div aria-live="polite">
        {isOut && <Typography>{readyMessage}</Typography>}
      </div>
      {isOut && (
        <Button onClick={onNewDay}>
          即刻玩
          <IconArrowRight />
        </Button>
      )}
    </div>
  );
};
