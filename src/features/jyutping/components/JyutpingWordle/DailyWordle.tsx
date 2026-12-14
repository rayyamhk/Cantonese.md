import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import { NextDay } from '@/features/jyutping/components/NextDay';
import {
  describeDate,
  getDay,
  getFirstDay,
} from '@/features/jyutping/lib/dailySchedule';
import {
  createWordle,
  type WordleDictionary,
  type WordleState,
} from '@/features/jyutping/lib/jyutpingWordle';
import {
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
  const openDay = (day: string): OpenedDay | undefined => {
    const target = getScheduledTarget(schedule, day);
    if (!target) {
      return undefined;
    }
    const state =
      getSavedWordle(day, target, dictionary) ?? createWordle(target);
    return { day, state };
  };

  const [opened, setOpened] = useState(() => openDay(getFirstDay()));
  // Not as the page opens: only 展開新一日 moves the focus onto the board
  const [hasAsked, setHasAsked] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const startNewDay = () => {
    const next = openDay(getDay(Date.now()));
    setOpened(next);
    setHasAsked(true);
    setAnnouncement(
      next ? `新一日題目，共 ${next.state.target.syllable.length} 格。` : '',
    );
  };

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
        key={day}
        day={day}
        initialState={state}
        dictionary={dictionary}
        isFocused={hasAsked}
        onStateChange={(updated) => saveWordle(day, updated)}
        onAnnounce={setAnnouncement}
        next={
          <NextDay
            day={day}
            readyMessage="今日嘅Wordle出咗喇！"
            onNewDay={startNewDay}
          />
        }
      />
      <Status>{announcement}</Status>
    </div>
  );
};
