import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  getFinished,
  saveFinished,
} from '@/features/jyutping/lib/finishedLadder';
import { createLadder } from '@/features/jyutping/lib/jyutpingLadder';
import type { LadderMap } from '@/features/jyutping/lib/ladderMap';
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
    const ladder = ends && createLadder(map, ...ends);
    // One finished on an earlier visit shows as it ended
    return { day, ladder, ...(ladder && getFinished(day, ladder)) };
  };
  const [{ day, ladder, time }, setOpened] = useState(() =>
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
    setAnnouncement(
      opened.ladder?.state === 'climbing' ? announceLadder(opened.ladder) : '',
    );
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
      <Typography variant="lead" className="text-center">
        {describeDay(day, ladder.par)}
      </Typography>
      <LadderBoard
        key={day}
        day={day}
        map={map}
        readings={readings}
        firstLadder={ladder}
        firstTime={time}
        isFocused={hasAsked}
        onAnnounce={setAnnouncement}
        onOver={(after, taken) => saveFinished(day, after, taken)}
        next={<NextLadder day={day} onNewDay={startNewDay} />}
      />
      <Status>{announcement}</Status>
    </div>
  );
};
