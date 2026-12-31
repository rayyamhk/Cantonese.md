// 粵拼Ladder as a daily game. Only a finished ladder is kept, done or given up,
// so that a later visit on its day shows it as it ended, and a reload before
// the end starts over.

import type { DailyGameDefinition } from '@/features/games/components/DailyGame';
import type { KeptGame } from '@/features/games/lib/dailyGame';
import {
  type CharacterSyllable,
  formatCharacterSyllable,
  parseCharacterSyllable,
} from '@/features/jyutping/lib/characterSyllable';
import {
  createSyllableLookup,
  type SyllableLookup,
} from '@/features/jyutping/lib/syllables';
import {
  createLadder,
  getResult,
  getRoute,
  giveUp,
  takeStep,
} from '@/features/jyutpingLadder/lib/jyutpingLadder';
import {
  type ClimbAction,
  type ClimbBoard,
  type ClimbFocusTarget,
  climbLadder,
  startClimb,
} from '@/features/jyutpingLadder/lib/ladderClimb';
import { ladderKeeping } from '@/features/jyutpingLadder/lib/ladderKeys';
import {
  createLadderMap,
  type LadderMap,
} from '@/features/jyutpingLadder/lib/ladderMap';
import {
  announceLadder,
  describeDay,
} from '@/features/jyutpingLadder/lib/ladderMessages';
import {
  type DailyClimb,
  type FinishedClimb,
  getScheduledEnds,
  type LadderSchedule,
} from '@/features/jyutpingLadder/lib/ladderSchedule';
import { getShareText } from '@/features/jyutpingLadder/lib/ladderShare';
import { dataAddresses } from '@/lib/addresses';
import { LadderBoard } from './LadderBoard';

// What the ladder makes of the syllable dictionary
export type LadderData = {
  map: LadderMap;
  dictionary: SyllableLookup;
};

// As kept, with its steps alone: they are climbed again by the rules, so how it
// ended is worked out, not kept
type Kept = {
  steps: string[]; // Each such as 交 gaau1, with the target last once done
  time: number; // How long it took, in milliseconds
  hints: number; // How many were used
};

const isKept = (kept: KeptGame): kept is Kept & KeptGame => {
  const { steps, time, hints } = kept as Partial<Kept>;
  return (
    Array.isArray(steps) &&
    steps.every((step) => typeof step === 'string') &&
    typeof time === 'number' &&
    typeof hints === 'number'
  );
};

const isOver = ({ ladder }: DailyClimb) => ladder.state !== 'climbing';

// Such as 貓 maau1 → 狗 gau2
const formatRungs = (rungs: CharacterSyllable[]) =>
  rungs.map(formatCharacterSyllable).join(' → ');

const describeDevRoute = (route: CharacterSyllable[]) =>
  route.length > 0
    ? `開發模式・最短路線：${formatRungs(route)}`
    : '開發模式・由呢度冇常用路線';

const announce = (climb: DailyClimb) =>
  isOver(climb) ? '' : announceLadder(climb.ladder);

export const ladderGame: DailyGameDefinition<
  DailyClimb,
  LadderData,
  LadderSchedule,
  ClimbBoard,
  ClimbAction,
  ClimbFocusTarget
> = {
  ...ladderKeeping,
  scheduleAddress: dataAddresses.ladderSchedule,
  prepare: (syllables) => {
    const dictionary = createSyllableLookup(syllables);
    return { dictionary, map: createLadderMap(dictionary) };
  },
  open: (schedule, day, { map }) => {
    const ends = getScheduledEnds(schedule, day);
    const ladder = ends && createLadder(map, ...ends);
    return ladder && { day, ladder };
  },
  isOver,
  serialize: ({ ladder, time }) => ({
    steps: ladder.steps.map(formatCharacterSyllable),
    time,
    hints: ladder.hintCount,
  }),
  restore: (kept, { day, ladder }) => {
    if (!isKept(kept)) {
      return undefined;
    }
    const { steps, time, hints } = kept;
    // The target, which is last once done, joins by itself with the step
    // before it, so taking it changes nothing
    const climbed = steps
      .map(parseCharacterSyllable)
      .reduce(takeStep, { ...ladder, hintCount: hints });
    // Fewer fit where the day's ladder has been replaced since
    return climbed.steps.length === steps.length
      ? { day, ladder: giveUp(climbed), time }
      : undefined;
  },
  startBoard: startClimb,
  gameOf: ({ climb }) => climb,
  firstFocus: (climb) => (isOver(climb) ? 'end' : 'field'),
  play: (board, action, { prepared, time }) =>
    climbLadder(board, action, { ...prepared, time }),
  describe: ({ day, ladder }) => describeDay(day, ladder.par),
  announceNewDay: announce,
  announceReplay: announce,
  shareText: (climb, { map }) =>
    getShareText(climb as FinishedClimb, getResult(climb.ladder, map)!),
  nextDayMessage: '今日嘅Ladder出咗喇！',
  missingMessage: '搵唔到字梯，遲啲再試下。',
  tally: {
    started: ({ day, ladder: { start, target, par } }) => ({
      event: 'ladder-started',
      fields: { day, question: formatRungs([start, target]), par },
    }),
    ended: ({ day, ladder: { start, target, par, steps, state } }) => ({
      event: 'ladder-ended',
      fields: {
        day,
        question: formatRungs([start, target]),
        par,
        steps: steps.length,
        result: state === 'done' ? 'solved' : 'failed',
      },
    }),
  },
  devHint: ({ ladder }, { map }) =>
    ladder.state === 'climbing'
      ? describeDevRoute(getRoute(ladder, map))
      : undefined,
  Board: LadderBoard,
};
