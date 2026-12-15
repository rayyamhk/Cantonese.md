import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import { useDailyPuzzle } from '@/features/jyutping/hooks/useDailyPuzzle';
import { describeDate } from '@/features/jyutping/lib/dailySchedule';
import {
  createJyutdle,
  type JyutdleDictionary,
  type JyutdleState,
} from '@/features/jyutping/lib/jyutdle';
import {
  getScheduledTarget,
  type JyutdleSchedule,
} from '@/features/jyutping/lib/jyutdleSchedule';
import {
  clearSavedJyutdle,
  getSavedJyutdle,
  saveJyutdle,
} from '@/features/jyutping/lib/savedJyutdle';
import { JyutdleBoard } from './JyutdleBoard';

type DailyJyutdleProps = {
  dictionary: JyutdleDictionary;
  schedule: JyutdleSchedule;
};

type OpenedDay = {
  day: string;
  state: JyutdleState;
};

export const DailyJyutdle = ({ dictionary, schedule }: DailyJyutdleProps) => {
  const {
    opened,
    boardKey,
    isFocused,
    announcement,
    setAnnouncement,
    startNewDay,
    replay,
  } = useDailyPuzzle<OpenedDay>({
    openDay: (day) => {
      const target = getScheduledTarget(schedule, day);
      if (!target) {
        return undefined;
      }
      const state =
        getSavedJyutdle(day, target, dictionary) ?? createJyutdle(target);
      return { day, state };
    },
    clearSaved: clearSavedJyutdle,
    announceNewDay: (next) =>
      next ? `新一日題目，共 ${next.state.target.syllable.length} 格。` : '',
  });

  if (!opened) {
    return (
      <Card className="mx-auto max-w-md items-center px-6 text-center">
        <Typography>搵唔到今日嘅題目，遲啲再試下。</Typography>
      </Card>
    );
  }

  const { day, state } = opened;
  const letterSlots = state.target.syllable.length - 1;

  return (
    <div className="relative flex flex-col gap-4">
      <Typography variant="lead" className="text-center">
        {`${describeDate(day)}・${letterSlots} 個字母＋聲調`}
      </Typography>
      <JyutdleBoard
        key={boardKey}
        day={day}
        initialState={state}
        dictionary={dictionary}
        isFocused={isFocused}
        onStateChange={(updated) => saveJyutdle(day, updated)}
        onAnnounce={setAnnouncement}
        onNewDay={startNewDay}
        onReplay={replay}
      />
      <Status>{announcement}</Status>
    </div>
  );
};
