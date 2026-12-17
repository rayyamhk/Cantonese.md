import type { ReactNode, RefObject } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import { ListenButton } from '@/components/ListenButton';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import type { LadderResult } from '@/features/jyutpingLadder/lib/jyutpingLadder';
import {
  describeHintCount,
  describeResult,
  describeTime,
  getLadderReportUrl,
} from '@/features/jyutpingLadder/lib/ladderMessages';
import type { FinishedClimb } from '@/features/jyutpingLadder/lib/ladderSchedule';
import { addresses } from '@/lib/addresses';

type LadderEndProps = {
  climb: FinishedClimb;
  result: LadderResult;
  titleRef: RefObject<HTMLParagraphElement | null>;
  children: ReactNode; // Sharing, and what is next
};

// Once a ladder is over: how it went, to share, then the next ladder and
// 粵拼練習. Once done, it shows the time and the hints, and a shortest route only
// where the reader's was longer. Once given up, it shows only the route, as the
// answer.
export const LadderEnd = ({
  climb,
  result,
  titleRef,
  children,
}: LadderEndProps) => {
  const { ladder, time } = climb;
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
          {isDone ? '成功完成' : '挑戰失敗'}
        </Typography>
        {isDone && (
          <>
            <Typography variant="muted">{describeResult(result)}</Typography>
            <Typography variant="muted" className="tabular-nums">
              {`所需時間：${describeTime(time)}`}
            </Typography>
            <Typography variant="muted">
              {describeHintCount(ladder.hintCount)}
            </Typography>
          </>
        )}
      </div>
      {isRouteShown && (
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1">
            <Typography variant="muted">最短路線</Typography>
            <ListenButton
              syllables={route.map(({ syllable }) => syllable)}
              variant="ghost"
              size="icon-xs"
              aria-label="聽最短路線讀音"
              className="text-muted-foreground hover:text-foreground"
            />
          </div>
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
      {children}
      {/* The ladder asks for no Jyutping, so this is where to learn it */}
      <ButtonLink href={addresses.jyutpingPractice.path} variant="link">
        想自己拼？試下粵拼練習
        <IconArrowRight />
      </ButtonLink>
      <Link
        href={getLadderReportUrl(ladder, route)}
        className="text-muted-foreground text-xs"
      >
        讀音有錯？話我哋知
      </Link>
    </div>
  );
};
