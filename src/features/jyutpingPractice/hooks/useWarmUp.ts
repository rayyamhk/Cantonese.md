import { useRef, useState } from 'react';
import {
  playPractice,
  type PracticeAction,
} from '@/features/jyutpingPractice/lib/jyutpingGame';
import { startWarmUp } from '@/features/jyutpingPractice/lib/warmUp';

// The round of a warm-up, kept here and nowhere else: no best score, and
// nothing in the mistake bank
export const useWarmUp = () => {
  const [round, setRound] = useState(() => startWarmUp());
  // The round as the last move left it, even before it shows, so that two
  // moves at once both count
  const latest = useRef(round);

  // Plays what the reader did, once, and hands back what the move says to do
  const play = (action: PracticeAction) => {
    const move = playPractice(latest.current, action);
    latest.current = move.round;
    setRound(move.round);
    return move;
  };

  return { round, play };
};
