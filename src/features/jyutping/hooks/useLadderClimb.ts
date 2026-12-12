import { useState } from 'react';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  followPath,
  getLastRung,
  getResult,
  giveUp,
  goBackTo,
  type Judgement,
  judgeStep,
  type Ladder,
  showHint,
  type Step,
  takeStep,
  undoStep,
} from '@/features/jyutping/lib/jyutpingLadder';
import type { LadderMap } from '@/features/jyutping/lib/ladderMap';
import {
  announceBranch,
  announceChoice,
  announceEnd,
  announceGoBack,
  announceStep,
  announceUndo,
  describeHint,
  explainRefusal,
} from '@/features/jyutping/lib/ladderMessages';
import type {
  DailyClimb,
  FinishedClimb,
} from '@/features/jyutping/lib/ladderSchedule';

// Where the focus goes after a move: back to the box, to the first reading to
// pick, or to how the ladder ended. Enter adds a step in the box and presses a
// button, so a ladder plays with the keyboard alone.
export type FocusTarget = 'field' | 'choice' | 'end';

type Board = {
  climb: DailyClimb;
  typed: string; // In the box
  // Why the last character was not a step, or the readings to pick from
  judgement: Exclude<Judgement, { result: 'step' }> | null;
};

// What a move does. The ladder and the box stay as they are unless it says
// otherwise, but a refusal or a choice goes, as it was about the move before.
type Move = {
  ladder?: Ladder;
  typed?: string;
  judgement?: Board['judgement'];
  announcement: string; // For a screen reader to say
  focus?: FocusTarget; // Stays where it is if left out
};

type LadderClimbOptions = {
  map: LadderMap;
  readings: AcceptedReadings;
  firstClimb: DailyClimb; // Without steps or, from an earlier visit, over
  isFocused: boolean; // Whether the board takes the focus as it shows
  onFocus: (target: FocusTarget) => void; // Moves the focus there
  onAnnounce: (announcement: string) => void; // For a screen reader to say
  onOver: (climb: FinishedClimb) => void; // Once done or given up
};

// One ladder as the reader climbs it: what the board shows, and each move
export const useLadderClimb = ({
  map,
  readings,
  firstClimb,
  isFocused,
  onFocus,
  onAnnounce,
  onOver,
}: LadderClimbOptions) => {
  const [board, setBoard] = useState<Board>({
    climb: firstClimb,
    typed: '',
    judgement: null,
  });
  const [startedAt] = useState(() => Date.now()); // When the ladder showed
  const wasOver = firstClimb.ladder.state !== 'climbing';
  const requestFocus = useFocusRequest<FocusTarget>(
    isFocused ? (wasOver ? 'end' : 'field') : null,
    onFocus,
  );

  const { climb, typed, judgement } = board;
  const { ladder } = climb;

  // Every move goes through here, so that none forgets what the last one left.
  // One that ends the ladder, done or given up, also stops the clock and says
  // how it ended.
  const move = ({ announcement, focus, ...changes }: Move) => {
    const after = changes.ladder ?? ladder;
    const result = getResult(after, map);
    if (result) {
      const time = Date.now() - startedAt;
      const finished = { ...climb, ladder: after, time };
      setBoard({ climb: finished, typed: '', judgement: null });
      onOver(finished);
      onAnnounce(announcement + announceEnd(after, result, time));
      requestFocus('end');
      return;
    }
    setBoard({
      climb: { ...climb, ladder: after },
      typed: changes.typed ?? typed,
      judgement: changes.judgement ?? null,
    });
    onAnnounce(announcement);
    if (focus) {
      requestFocus(focus);
    }
  };

  const take = (step: Step) => {
    const after = takeStep(ladder, step);
    // The reader's step, and the target if the game added it
    const added = after.steps.slice(ladder.steps.length);
    move({
      ladder: after,
      typed: '',
      announcement: added.map(announceStep).join(''),
      focus: 'field',
    });
  };

  const add = () => {
    const judged = judgeStep(ladder, readings, typed);
    if (judged.result === 'step') {
      take(judged.step);
    } else if (judged.result === 'choice') {
      move({
        judgement: judged,
        announcement: announceChoice(judged.steps),
        focus: 'choice',
      });
    } else {
      move({
        judgement: judged,
        announcement: explainRefusal(judged, getLastRung(ladder).syllable),
        focus: 'field',
      });
    }
  };

  const undo = () => {
    const taken = ladder.steps.at(-1);
    move({
      ladder: undoStep(ladder),
      announcement: taken ? announceUndo(taken) : '',
      // 撤回 keeps the focus until there is nothing left to take back
      focus: ladder.steps.length === 1 ? 'field' : undefined,
    });
  };

  // To a rung above the last, which keeps the steps after it as a path
  const goBack = (length: number) => {
    const after = goBackTo(ladder, length);
    move({
      ladder: after,
      announcement: announceGoBack(getLastRung(after)),
      focus: 'field',
    });
  };

  // To the end of a path tried, which keeps the one it leaves
  const follow = (path: Step[]) => {
    const after = followPath(ladder, path);
    move({
      ladder: after,
      announcement: announceBranch(getLastRung(after)),
      focus: 'field',
    });
  };

  const askHint = () => {
    const after = showHint(ladder, map);
    move({
      ladder: after,
      judgement, // Still about the character in the box
      announcement: after.hint ? describeHint(after.hint) : '',
    });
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
    // Says nothing, so that the same refusal twice is heard twice
    type: (text: string) => move({ typed: text, announcement: '' }),
    add,
    take,
    undo,
    goBack,
    follow,
    askHint,
    giveUp: () => move({ ladder: giveUp(ladder), announcement: '' }),
  };
};
