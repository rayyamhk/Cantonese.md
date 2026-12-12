import { IconArrowRight } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { useNow } from '@/features/jyutping/hooks/useNow';
import { describeCountdown } from '@/features/jyutping/lib/ladderMessages';
import { getDay, getDayEnd } from '@/features/jyutping/lib/ladderSchedule';

type NextLadderProps = {
  day: string; // The day of the ladder that is over
  title?: string; // Shown until the next ladder is out
  onNewDay: () => void;
};

// Once a ladder is over: how long until the next, then a button that starts
// it. The button shows at once where the ladder outlasted its own day.
export const NextLadder = ({ day, title, onNewDay }: NextLadderProps) => {
  const now = useNow();
  const isOut = getDay(now) !== day;

  return (
    <div className="flex flex-col items-center gap-3">
      {!isOut && (
        <>
          {title && (
            <Typography variant="h4" as="p">
              {title}
            </Typography>
          )}
          <Typography className="tabular-nums">
            {`下一條：${describeCountdown(getDayEnd(day) - now)}`}
          </Typography>
        </>
      )}
      {/* Always here, so that a screen reader says when the ladder is out */}
      <div aria-live="polite">
        {isOut && <Typography>今日嘅Ladder出咗喇！</Typography>}
      </div>
      {isOut && (
        <Button onClick={onNewDay}>
          展開新一日
          <IconArrowRight />
        </Button>
      )}
    </div>
  );
};
