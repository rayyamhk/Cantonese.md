import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import { useDailyPuzzle } from '@/features/jyutping/hooks/useDailyPuzzle';
import { describeDate } from '@/features/jyutping/lib/dailySchedule';
import {
  createWordle,
  type WordleDictionary,
  type WordleState,
} from '@/features/jyutping/lib/jyutpingWordle';
import {
  clearSavedWordle,
  getSavedWordle,
  saveWordle,
} from '@/features/jyutping/lib/savedWordle';
import {
  getScheduledTarget,
  type WordleSchedule,
} from '@/features/jyutping/lib/wordleSchedule';
import { WordleBoard } from './WordleBoard';

type DailyWordleProps = {
  dictionary: WordleDictionary;
  schedule: WordleSchedule;
};

type OpenedDay = {
  day: string;
  state: WordleState;
};

export const DailyWordle = ({ dictionary, schedule }: DailyWordleProps) => {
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
        getSavedWordle(day, target, dictionary) ?? createWordle(target);
      return { day, state };
    },
    clearSaved: clearSavedWordle,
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
      <WordleBoard
        key={boardKey}
        day={day}
        initialState={state}
        dictionary={dictionary}
        isFocused={isFocused}
        onStateChange={(updated) => saveWordle(day, updated)}
        onAnnounce={setAnnouncement}
        onNewDay={startNewDay}
        onReplay={replay}
      />
      <Status>{announcement}</Status>
    </div>
  );
};
