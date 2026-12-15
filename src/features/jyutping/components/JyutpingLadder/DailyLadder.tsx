import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import { useDailyPuzzle } from '@/features/jyutping/hooks/useDailyPuzzle';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  clearFinished,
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
  type DailyClimb,
  getScheduledEnds,
  type LadderSchedule,
} from '@/features/jyutping/lib/ladderSchedule';
import { LadderBoard } from './LadderBoard';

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
  const announce = (climb: DailyClimb | undefined) =>
    climb?.ladder.state === 'climbing' ? announceLadder(climb.ladder) : '';

  const {
    opened,
    boardKey,
    isFocused,
    announcement,
    setAnnouncement,
    startNewDay,
    replay,
  } = useDailyPuzzle({
    openDay: (day) => {
      const ends = getScheduledEnds(schedule, day);
      const ladder = ends && createLadder(map, ...ends);
      // One finished on an earlier visit shows as it ended
      return ladder && (getFinished({ day, ladder }) ?? { day, ladder });
    },
    clearSaved: clearFinished,
    announceNewDay: announce,
    announceReplay: announce,
  });

  if (!opened) {
    return (
      <Card className="mx-auto max-w-md items-center px-6 text-center">
        <Typography>搵唔到字梯，遲啲再試下。</Typography>
      </Card>
    );
  }

  const { day, ladder } = opened;
  return (
    <div className="relative flex flex-col gap-4">
      <Typography variant="lead" className="text-center">
        {describeDay(day, ladder.par)}
      </Typography>
      <LadderBoard
        key={boardKey}
        map={map}
        readings={readings}
        firstClimb={opened}
        isFocused={isFocused}
        onAnnounce={setAnnouncement}
        onOver={saveFinished}
        onNewDay={startNewDay}
        onReplay={replay}
      />
      <Status>{announcement}</Status>
    </div>
  );
};
