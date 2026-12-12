import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  getFinishedDay,
  markFinished,
} from '@/features/jyutping/lib/finishedLadder';
import {
  createLadder,
  type LadderMap,
} from '@/features/jyutping/lib/jyutpingLadder';
import {
  announceLadder,
  describeDay,
} from '@/features/jyutping/lib/ladderMessages';
import {
  getDay,
  getScheduledEnds,
  isDay,
  type LadderSchedule,
} from '@/features/jyutping/lib/ladderSchedule';
import { LadderBoard } from './LadderBoard';
import { NextLadder } from './NextLadder';

// The day to open with: today or, in pnpm dev only, the one in ?date=
const getFirstDay = () => {
  if (process.env.NODE_ENV === 'development') {
    const day = new URLSearchParams(location.search).get('date');
    if (day && isDay(day)) {
      return day;
    }
  }
  return getDay(Date.now());
};

type DailyLadderProps = {
  map: LadderMap;
  readings: AcceptedReadings;
  schedule: LadderSchedule;
};

// The day's ladder, the same for everyone. It stays past midnight, so that
// nobody loses one under way, until the reader asks for the new day's. Made
// only in the browser, once the data has loaded, as the page's HTML cannot
// know the day.
export const DailyLadder = ({ map, readings, schedule }: DailyLadderProps) => {
  const openDay = (day: string) => {
    const ends = getScheduledEnds(schedule, day);
    return {
      day,
      ladder: ends && createLadder(map, ...ends),
      // One finished on an earlier visit does not show again
      isOver: getFinishedDay() === day,
    };
  };
  const [{ day, ladder, isOver }, setOpened] = useState(() =>
    openDay(getFirstDay()),
  );
  // Not as the page opens: only a move the reader made takes the focus
  const [hasAsked, setHasAsked] = useState(false);
  // What a screen reader hears of the last move. Nothing as the page opens,
  // and nothing once the reader types again, so that the same refusal twice
  // is heard twice. Here, so that the line outlasts the board of a day.
  const [announcement, setAnnouncement] = useState('');

  const startNewDay = () => {
    const opened = openDay(getDay(Date.now()));
    setOpened(opened);
    setHasAsked(true);
    setAnnouncement(opened.ladder ? announceLadder(opened.ladder) : '');
  };

  if (!ladder) {
    return (
      <Card className="mx-auto max-w-md items-center px-6 text-center">
        <Typography>搵唔到字梯，遲啲再試下。</Typography>
      </Card>
    );
  }

  return (
    <div className="relative flex flex-col gap-4">
      <Typography variant="muted" className="text-center">
        {describeDay(day, ladder.par)}
      </Typography>
      {isOver ? (
        <Card className="mx-auto w-full max-w-md items-center px-6 text-center">
          <NextLadder
            day={day}
            title="今日嘅Ladder玩完喇"
            onNewDay={startNewDay}
          />
        </Card>
      ) : (
        <LadderBoard
          key={day}
          map={map}
          readings={readings}
          firstLadder={ladder}
          isFocused={hasAsked}
          onAnnounce={setAnnouncement}
          onOver={() => markFinished(day)}
          next={<NextLadder day={day} onNewDay={startNewDay} />}
        />
      )}
      <Status>{announcement}</Status>
    </div>
  );
};
