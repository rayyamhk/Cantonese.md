import { useState } from 'react';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  getLastRung,
  getResult,
  type Step,
} from '@/features/jyutping/lib/jyutpingLadder';
import {
  type ClimbAction,
  type ClimbFocusTarget,
  climbLadder,
  startClimb,
} from '@/features/jyutping/lib/ladderClimb';
import type { LadderMap } from '@/features/jyutping/lib/ladderMap';
import { explainRefusal } from '@/features/jyutping/lib/ladderMessages';
import type {
  DailyClimb,
  FinishedClimb,
} from '@/features/jyutping/lib/ladderSchedule';

type LadderClimbOptions = {
  map: LadderMap;
  readings: AcceptedReadings;
  firstClimb: DailyClimb; // Without steps or, from an earlier visit, over
  isFocused: boolean; // Whether the board takes the focus as it shows
  onFocus: (target: ClimbFocusTarget) => void; // Moves the focus there
  onAnnounce: (announcement: string) => void; // For a screen reader to say
  onOver: (climb: FinishedClimb) => void; // Once done or given up
};

// One ladder as the reader climbs it: turns what the reader does into moves,
// and does what each move says (announce, move the focus, tell it is over).
export const useLadderClimb = ({
  map,
  readings,
  firstClimb,
  isFocused,
  onFocus,
  onAnnounce,
  onOver,
}: LadderClimbOptions) => {
  const [board, setBoard] = useState(() => startClimb(firstClimb));
  const [startedAt] = useState(() => Date.now()); // When the ladder showed
  const wasOver = firstClimb.ladder.state !== 'climbing';
  const requestFocus = useFocusRequest<ClimbFocusTarget>(
    isFocused ? (wasOver ? 'end' : 'field') : null,
    onFocus,
  );

  const { climb, typed, judgement } = board;
  const { ladder } = climb;

  const act = (action: ClimbAction) => {
    const time = Date.now() - startedAt;
    const move = climbLadder(board, action, { map, readings, time });
    setBoard(move.board);
    if (move.over) {
      onOver(move.over);
    }
    onAnnounce(move.announcement);
    if (move.focus) {
      requestFocus(move.focus);
    }
  };

  return {
    climb,
    result: getResult(ladder, map), // Once it is over
    startedAt,
    wasOver, // From an earlier visit
    typed,
    refusal:
      judgement && judgement.result !== 'choice'
        ? explainRefusal(judgement, getLastRung(ladder).syllable)
        : null,
    choice: judgement?.result === 'choice' ? judgement.steps : null,
    type: (text: string) => act({ type: 'type', text }),
    add: () => act({ type: 'add' }),
    take: (step: Step) => act({ type: 'take', step }),
    undo: () => act({ type: 'undo' }),
    goBack: (length: number) => act({ type: 'goBack', length }),
    follow: (path: Step[]) => act({ type: 'follow', path }),
    askHint: () => act({ type: 'hint' }),
    giveUp: () => act({ type: 'giveUp' }),
  };
};
