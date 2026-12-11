// What 粵拼字梯 says: what a step changed, why one is refused, and how a
// ladder ended. The rules in jyutpingLadder.ts give only the data.

import { githubAddresses } from '@/lib/addresses';
import type {
  Change,
  Judgement,
  Ladder,
  LadderResult,
  LazySound,
  Part,
  Rung,
} from './jyutpingLadder';

export const partNames: Record<Part, string> = {
  initial: '聲母',
  final: '韻母',
  tone: '聲調',
};

// 提示: the part to change next
export const describeHint = (part: Part) => `試下改${partNames[part]}`;

// No initial, as in 愛 oi3, is written out, so that the arrow has two ends
const shown = (sound: string) => sound || '冇';

// Such as 聲母 m → g
export const describeChange = ({ part, from, to }: Change) =>
  `${partNames[part]} ${shown(from)} → ${shown(to)}`;

// How many readers say a reading, such as n as l
const describeLazySound = ({ from, to }: LazySound) => {
  if (to === '') {
    return `好多人漏咗 ${from}。`;
  }
  if (from === '') {
    return `好多人喺前面加咗 ${to}。`;
  }
  return `好多人將 ${from} 讀成 ${to}。`;
};

type Refusal = Exclude<Judgement, { result: 'step' } | { result: 'choice' }>;

// Why a character is not a step from the last syllable
export const explainRefusal = (refusal: Refusal, last: string) => {
  switch (refusal.result) {
    case 'notOneCharacter':
      return '打一個中文字';
    case 'noReadings':
      return '搵唔到呢個字嘅讀音';
    case 'lazy':
      return `${refusal.character}讀 ${refusal.reading}，唔係 ${refusal.form}。${describeLazySound(refusal.sound)}`;
    case 'tooFar':
      return `${refusal.character}讀 ${refusal.readings.join('、')}，同 ${last} 唔係只差一樣。`;
  }
};

// Such as 4 步（最少 3 步）
export const describeResult = ({ stepCount, par, isFewest }: LadderResult) =>
  isFewest ? '最少步數！' : `${stepCount} 步（最少 ${par} 步）`;

const describeRungs = (rungs: Rung[]) =>
  rungs.map(({ character, syllable }) => `${character} ${syllable}`);

// An issue that lists every character the ladder showed with its reading, for
// the reader to say which one is wrong
export const getLadderReportUrl = (ladder: Ladder, route: Rung[]) => {
  const rungs = [ladder.start, ...ladder.steps, ladder.target, ...route];
  const seen = new Set<string>();
  const shownRungs = describeRungs(rungs).filter((rung) => {
    if (seen.has(rung)) {
      return false;
    }
    seen.add(rung);
    return true;
  });

  return githubAddresses.newIssue({
    template: 'jyutping_error.md',
    title: `粵拼錯誤：${ladder.start.character}→${ladder.target.character}`,
    body: [
      `顯示嘅粵拼：${shownRungs.join('、')}，`,
      '正確嘅粵拼：，',
      '出處：粵拼字梯。',
    ].join('\n'),
  });
};
