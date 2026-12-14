import { NextDay } from '@/features/jyutping/components/NextDay';

type NextLadderProps = {
  day: string; // The day of the ladder that is over
  onNewDay: () => void;
};

// Once a ladder is over: how long until the next, then a button that starts
// it. The button shows at once where the ladder outlasted its own day.
export const NextLadder = ({ day, onNewDay }: NextLadderProps) => (
  <NextDay day={day} readyMessage="今日嘅Ladder出咗喇！" onNewDay={onNewDay} />
);
