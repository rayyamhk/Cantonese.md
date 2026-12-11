// What 粵拼字梯 says, on the page and to screen readers: what a step changed,
// why one is refused, and how a ladder ended. The rules in jyutpingLadder.ts
// give only the data.

import { githubAddresses } from '@/lib/addresses';
import type {
  Change,
  Judgement,
  Ladder,
  LadderResult,
  LazySound,
  Part,
  Rung,
  Step,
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

const describeRung = ({ character, syllable }: Rung) =>
  `${character} ${syllable}`;
const describeRungs = (rungs: Rung[]) => rungs.map(describeRung);

// The shortest route shown once a ladder is over: from the start once done,
// beside the reader's, and from where the reader stopped once given up
export const getShownRoute = (ladder: Ladder, { route }: LadderResult) => [
  ladder.state === 'done'
    ? ladder.start
    : (ladder.steps.at(-1) ?? ladder.start),
  ...route,
];

// What a screen reader hears of each move. A step is read in words, so that
// nothing rests on what the page shows.
export const announceLadder = ({ start, target, par }: Ladder) =>
  `由${describeRung(start)} 行到${describeRung(target)}，最少 ${par} 步。`;

export const announceStep = ({ character, syllable, change }: Step) =>
  `${character}，${syllable}，改咗${partNames[change.part]}。`;

export const announceChoice = (steps: Step[]) => {
  const readings = steps.map(({ syllable }) => syllable);
  const last = readings.pop();
  return `你諗緊邊個音？${readings.join('、')} 定 ${last}？`;
};

export const announceUndo = (step: Step) => `撤回咗${describeRung(step)}。`;

export const announceEnd = (ladder: Ladder, result: LadderResult) => {
  if (ladder.state !== 'done') {
    return `答案：${describeRungs(getShownRoute(ladder, result)).join('、')}。`;
  }
  const { stepCount, par, isFewest } = result;
  return isFewest
    ? `行到終點！用咗 ${stepCount} 步，係最少步數。`
    : `行到終點！用咗 ${stepCount} 步，最少 ${par} 步。`;
};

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
