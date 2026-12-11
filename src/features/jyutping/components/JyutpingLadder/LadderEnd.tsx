import type { RefObject } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import {
  getResult,
  type Ladder,
  type LadderMap,
} from '@/features/jyutping/lib/jyutpingLadder';
import {
  describeResult,
  getLadderReportUrl,
  getShownRoute,
} from '@/features/jyutping/lib/ladderMessages';

type LadderEndProps = {
  ladder: Ladder;
  map: LadderMap;
  onNext: () => void;
  nextRef: RefObject<HTMLButtonElement | null>;
};

// Once a ladder is over: how it went, a shortest route, and the next ladder
export const LadderEnd = ({ ladder, map, onNext, nextRef }: LadderEndProps) => {
  const result = getResult(ladder, map);
  if (!result) {
    return null;
  }
  const isDone = ladder.state === 'done';
  const route = getShownRoute(ladder, result);

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Typography variant="h4" as="p">
        {isDone ? describeResult(result) : '答案'}
      </Typography>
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
      <Button ref={nextRef} onClick={onNext}>
        下一條
        <IconArrowRight />
      </Button>
      <Link
        href={getLadderReportUrl(ladder, result.route)}
        className="text-muted-foreground text-xs"
      >
        讀音有錯？話我哋知
      </Link>
    </div>
  );
};
