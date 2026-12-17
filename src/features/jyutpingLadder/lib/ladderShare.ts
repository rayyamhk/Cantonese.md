// What a reader shares of a ladder once it is over. Everyone has the same
// ladder that day, so it shows how the climb went, not which characters it
// went by: a square for each step, coloured by the part that changed.

import { describeDate } from '@/features/games/lib/dailySchedule';
import type { Part } from '@/features/jyutping/lib/syllableParts';
import { addresses } from '@/lib/addresses';
import { siteName } from '@/lib/pageSeo';
import type { LadderResult } from './jyutpingLadder';
import { describeTime } from './ladderMessages';
import type { FinishedClimb } from './ladderSchedule';

const squares: Record<Part, string> = {
  initial: '🟦',
  final: '🟩',
  tone: '🟨',
};

export const getShareText = (
  { day, ladder, time }: FinishedClimb,
  { stepCount, par, isFewest }: LadderResult,
) => {
  const { start, target, steps, hintCount } = ladder;
  const isDone = ladder.state === 'done';
  const hints = `💡 ${hintCount === 0 ? '冇用提示' : `${hintCount} 次提示`}`;
  const fewest = isFewest ? '最少步數' : `最少 ${par} 步`;
  const climb = steps.map(({ change }) => squares[change.part]).join('');

  return [
    `粵拼Ladder | ${siteName}`,
    describeDate(day),
    `${start.character} → ${target.character}`,
    ...(climb ? [climb] : []), // None where given up without a step
    isDone
      ? `行咗 ${stepCount} 步（${fewest}）・⏱️ ${describeTime(time)}・${hints}`
      : '🏳️ 挑戰失敗',
    isDone ? '你又要行幾多步？' : '你又行唔行到？',
    addresses.jyutpingLadder.shareUrl,
  ].join('\n');
};
