import type { ReactNode, RefObject } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import type {
  Ladder,
  LadderResult,
} from '@/features/jyutping/lib/jyutpingLadder';
import {
  describeHintCount,
  describeResult,
  describeTime,
  getLadderReportUrl,
} from '@/features/jyutping/lib/ladderMessages';
import { getShareText } from '@/features/jyutping/lib/ladderShare';
import { LadderShareButton } from './LadderShareButton';

type LadderEndProps = {
  day: string; // The ladder's own, such as 2026-12-11
  ladder: Ladder;
  result: LadderResult;
  time: number; // How long it took, in milliseconds
  titleRef: RefObject<HTMLParagraphElement | null>;
  onAnnounce: (announcement: string) => void; // For a screen reader to say
  next: ReactNode; // How the reader gets to the next ladder
};

// Once a ladder is over: how it went, to share, and what is next. Once done, it
// shows the time, and a shortest route only where the reader's was longer. Once
// given up, it shows the route as the answer, and no time.
export const LadderEnd = ({
  day,
  ladder,
  result,
  time,
  titleRef,
  onAnnounce,
  next,
}: LadderEndProps) => {
  const isDone = ladder.state === 'done';
  const isRouteShown = !isDone || !result.isFewest;
  // The report lists only what the page shows
  const route = isRouteShown ? result.route : [];

  return (
    <div className="relative flex flex-col items-center gap-4 text-center">
      <div className="flex flex-col items-center gap-1">
        {/* Takes the focus once the ladder is over, but not with Tab */}
        <Typography
          ref={titleRef}
          variant="h4"
          as="p"
          tabIndex={-1}
          className="outline-none"
        >
          {isDone ? '成功完成' : '答案'}
        </Typography>
        {isDone && (
          <>
            <Typography variant="muted">{describeResult(result)}</Typography>
            <Typography variant="muted" className="tabular-nums">
              {`所需時間：${describeTime(time)}`}
            </Typography>
          </>
        )}
        <Typography variant="muted">
          {describeHintCount(ladder.hintCount)}
        </Typography>
      </div>
      {isRouteShown && (
        <div className="flex flex-col items-center gap-1">
          <Typography variant="muted">最短路線</Typography>
          <ol
            aria-label="最短路線"
            className="flex flex-wrap justify-center gap-x-1 gap-y-1 text-sm"
          >
            {route.map(({ character, syllable }, index) => (
              <li key={index} className="flex items-center gap-1">
                {index > 0 && (
                  <IconArrowRight
                    aria-hidden
                    className="text-muted-foreground size-3"
                  />
                )}
                <span>
                  {character} {syllable}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <LadderShareButton
        text={getShareText(day, ladder, result, time)}
        onAnnounce={onAnnounce}
      />
      {next}
      <Link
        href={getLadderReportUrl(ladder, route)}
        className="text-muted-foreground text-xs"
      >
        讀音有錯？話我哋知
      </Link>
    </div>
  );
};
