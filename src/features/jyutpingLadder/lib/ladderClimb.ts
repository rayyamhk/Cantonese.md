// The rules of a move on a Jyutping ladder: given the board and what the reader
// did, the next board and what the page should do about it (say, focus, and
// who to tell that the ladder is over). Pure, so that the climb hook only
// turns what the reader does into actions and does what a move says.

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
} from './jyutpingLadder';
import type { LadderMap } from './ladderMap';
import {
  announceBranch,
  announceChoice,
  announceEnd,
  announceGoBack,
  announceStep,
  announceUndo,
  describeHint,
  explainRefusal,
} from './ladderMessages';
import type { DailyClimb, FinishedClimb } from './ladderSchedule';

// Where the focus goes after a move: back to the box, to the first reading to
// pick, or to how the ladder ended. Enter adds a step in the box and presses a
// button, so a ladder plays with the keyboard alone.
export type ClimbFocusTarget = 'field' | 'choice' | 'end';

export type ClimbBoard = {
  climb: DailyClimb;
  typed: string; // In the box
  // Why the last character was not a step, or the readings to pick from
  judgement: Exclude<Judgement, { result: 'step' }> | null;
};

export type ClimbAction =
  | { type: 'type'; text: string } // What the box holds now
  | { type: 'add' } // The character in the box
  | { type: 'take'; step: Step } // A reading picked from a choice
  | { type: 'undo' } // 撤回
  | { type: 'goBack'; length: number } // To the rung after this many steps
  | { type: 'follow'; path: Step[] } // To the end of a path tried
  | { type: 'hint' } // 提示
  | { type: 'giveUp' }; // 睇答案

export type ClimbMove = {
  board: ClimbBoard;
  // For a screen reader to say. An empty one clears what it said, so that the
  // same refusal twice is heard twice.
  announcement: string;
  focus?: ClimbFocusTarget; // Stays where it is if left out
  over?: FinishedClimb; // Once the ladder is done or given up
};

// What a move needs besides the board and the action
export type ClimbContext = {
  map: LadderMap;
  readings: AcceptedReadings;
  time: number; // Milliseconds since the ladder showed, as it counts if it ends
};

export const startClimb = (climb: DailyClimb): ClimbBoard => ({
  climb,
  typed: '',
  judgement: null,
});

// What a move leaves of the board. The ladder and the box stay as they are
// unless it says otherwise, but a refusal or a choice goes, as it was about
// the move before.
type Changes = {
  ladder?: Ladder;
  typed?: string;
  judgement?: ClimbBoard['judgement'];
};

// Every move goes through here, so that none forgets what the last one left.
// One that ends the ladder, done or given up, also stops the clock and says
// how it ended.
const advance = (
  board: ClimbBoard,
  { map, time }: ClimbContext,
  changes: Changes,
  announcement: string,
  focus?: ClimbFocusTarget,
): ClimbMove => {
  const { climb, typed } = board;
  const ladder = changes.ladder ?? climb.ladder;
  const result = getResult(ladder, map);
  if (result) {
    const over = { ...climb, ladder, time };
    return {
      board: startClimb(over),
      announcement: announcement + announceEnd(ladder, result, time),
      focus: 'end',
      over,
    };
  }
  return {
    board: {
      climb: { ...climb, ladder },
      typed: changes.typed ?? typed,
      judgement: changes.judgement ?? null,
    },
    announcement,
    focus,
  };
};

const take = (board: ClimbBoard, context: ClimbContext, step: Step) => {
  const { ladder } = board.climb;
  const after = takeStep(ladder, step);
  // The reader's step, and the target if the game added it
  const added = after.steps.slice(ladder.steps.length);
  return advance(
    board,
    context,
    { ladder: after, typed: '' },
    added.map(announceStep).join(''),
    'field',
  );
};

const add = (board: ClimbBoard, context: ClimbContext) => {
  const { ladder } = board.climb;
  const judged = judgeStep(ladder, context.readings, board.typed);
  if (judged.result === 'step') {
    return take(board, context, judged.step);
  }
  if (judged.result === 'choice') {
    return advance(
      board,
      context,
      { judgement: judged },
      announceChoice(judged.steps),
      'choice',
    );
  }
  return advance(
    board,
    context,
    { judgement: judged },
    explainRefusal(judged, getLastRung(ladder).syllable),
    'field',
  );
};

export const climbLadder = (
  board: ClimbBoard,
  action: ClimbAction,
  context: ClimbContext,
): ClimbMove => {
  const { ladder } = board.climb;
  if (ladder.state !== 'climbing') {
    return { board, announcement: '' };
  }

  switch (action.type) {
    case 'type':
      return advance(board, context, { typed: action.text }, '');
    case 'add':
      return add(board, context);
    case 'take':
      return take(board, context, action.step);
    case 'undo': {
      const taken = ladder.steps.at(-1);
      return advance(
        board,
        context,
        { ladder: undoStep(ladder) },
        taken ? announceUndo(taken) : '',
        // 撤回 keeps the focus until there is nothing left to take back
        ladder.steps.length === 1 ? 'field' : undefined,
      );
    }
    case 'goBack': {
      // To a rung above the last, which keeps the steps after it as a path
      const after = goBackTo(ladder, action.length);
      return advance(
        board,
        context,
        { ladder: after },
        announceGoBack(getLastRung(after)),
        'field',
      );
    }
    case 'follow': {
      // To the end of a path tried, which keeps the one it leaves
      const after = followPath(ladder, action.path);
      return advance(
        board,
        context,
        { ladder: after },
        announceBranch(getLastRung(after)),
        'field',
      );
    }
    case 'hint': {
      const after = showHint(ladder, context.map);
      return advance(
        board,
        context,
        {
          ladder: after,
          judgement: board.judgement, // Still about the character in the box
        },
        after.hint ? describeHint(after.hint) : '',
      );
    }
    case 'giveUp':
      return advance(board, context, { ladder: giveUp(ladder) }, '');
  }
};
