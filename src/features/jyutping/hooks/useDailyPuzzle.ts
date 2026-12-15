import { useState } from 'react';
import { getDay, getFirstDay } from '@/features/jyutping/lib/dailySchedule';

type DailyPuzzleOptions<Puzzle extends { day: string }> = {
  openDay: (day: string) => Puzzle | undefined;
  clearSaved: () => void;
  announceNewDay: (puzzle: Puzzle | undefined) => string;
  announceReplay?: (puzzle: Puzzle | undefined) => string;
};

// Shared daily puzzle lifecycle for 粵拼Ladder and 粵拼Wordle: opens the first
// day, advances to Hong Kong's current day, or clears saved state to replay
// the current day in development, tracking board remount key, focus and status.
export const useDailyPuzzle = <Puzzle extends { day: string }>({
  openDay,
  clearSaved,
  announceNewDay,
  announceReplay = () => '',
}: DailyPuzzleOptions<Puzzle>) => {
  const [opened, setOpened] = useState(() => openDay(getFirstDay()));
  const [run, setRun] = useState(0);
  // Not as the page opens: only 展開新一日 or dev replay moves focus onto the board
  const [isFocused, setIsFocused] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const startDay = (
    day: string,
    announce: (puzzle: Puzzle | undefined) => string,
    reset = false,
  ) => {
    if (reset) {
      clearSaved();
      setRun((count) => count + 1);
    }
    const next = openDay(day);
    setOpened(next);
    setIsFocused(true);
    setAnnouncement(announce(next));
  };

  const startNewDay = () => startDay(getDay(Date.now()), announceNewDay);

  const replay = () => {
    if (!opened) {
      return;
    }
    startDay(opened.day, announceReplay, true);
  };

  return {
    opened,
    boardKey: opened ? `${opened.day}:${run}` : '',
    isFocused,
    announcement,
    setAnnouncement,
    startNewDay,
    replay,
  };
};
