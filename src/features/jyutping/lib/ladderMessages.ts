// What 粵拼Ladder says, on the page and to screen readers: what a step changed,
// why one is refused, and how a ladder ended. The rules in jyutpingLadder.ts
// give only the data.

import { githubAddresses } from '@/lib/addresses';
import type {
  Judgement,
  Ladder,
  LadderResult,
  LazySound,
  Step,
} from './jyutpingLadder';
import type { Rung } from './ladderMap';
import { getDayNumber } from './ladderSchedule';
import type { Change, Part } from './syllableParts';

export const partNames: Record<Part, string> = {
  initial: '聲母',
  final: '韻母',
  tone: '聲調',
};

// 提示: the part to change next
export const describeHint = (part: Part) => `試下改${partNames[part]}`;

// How many hints a ladder took, such as 提示次數：0
export const describeHintCount = (count: number) => `提示次數：${count}`;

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

// What the box is for: some take it for one to type Jyutping in
export const characterPrompt = '打一個中文字';

type Refusal = Exclude<Judgement, { result: 'step' } | { result: 'choice' }>;

// Why a character is not a step from the last syllable
export const explainRefusal = (refusal: Refusal, last: string) => {
  switch (refusal.result) {
    case 'notOneCharacter':
      return characterPrompt;
    case 'jyutping':
      return '要打中文字，唔係打粵拼';
    case 'noReadings':
      return '搵唔到呢個字嘅讀音';
    case 'lazy':
      return `${refusal.character}讀 ${refusal.reading}，唔係 ${refusal.form}。${describeLazySound(refusal.sound)}`;
    case 'tooFar':
      // One with the sound of the last changes nothing, rather than too much
      if (refusal.readings.includes(last)) {
        return `${refusal.character}都係讀 ${last}，同上一步一樣。要改聲母、韻母或者聲調其中一樣。`;
      }
      return `${refusal.character}讀 ${refusal.readings.join('、')}，同 ${last} 唔係只差一樣。`;
  }
};

// Such as 用咗 4 步（最少 3 步）
export const describeResult = ({ stepCount, par, isFewest }: LadderResult) =>
  isFewest ? '用咗最少步數' : `用咗 ${stepCount} 步（最少 ${par} 步）`;

// The whole seconds of a time in milliseconds, as minutes and seconds
const splitTime = (time: number) => {
  const seconds = Math.floor(time / 1000);
  return { minutes: Math.floor(seconds / 60), seconds: seconds % 60 };
};

// How long a ladder took, such as 1:23. Past an hour, the minutes go on.
export const describeTime = (time: number) => {
  const { minutes, seconds } = splitTime(time);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

// How long until the next ladder. A second under way counts as whole, so that
// it never reads 00:00:00.
export const describeCountdown = (time: number) => {
  const seconds = Math.ceil(time / 1000);
  const left = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  return `下一條題目會喺${left}後出現`;
};

// Such as 第 345 題・2026年12月11日
export const describeDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return `第 ${getDayNumber(day)} 題・${year}年${month}月${date}日`;
};

// Such as 第 345 題・2026年12月11日・難度：4 步
export const describeDay = (day: string, par: number) =>
  `${describeDate(day)}・難度：${par} 步`;

// How long a ladder took in words, for screen readers, such as 1 分 23 秒
export const sayTime = (time: number) => {
  const { minutes, seconds } = splitTime(time);
  if (minutes === 0) {
    return `${seconds} 秒`;
  }
  return seconds === 0 ? `${minutes} 分鐘` : `${minutes} 分 ${seconds} 秒`;
};

const describeRung = ({ character, syllable }: Rung) =>
  `${character} ${syllable}`;
const describeRungs = (rungs: Rung[]) => rungs.map(describeRung);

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

export const announceGoBack = (rung: Rung) => `返咗去${describeRung(rung)}。`;

export const announceBranch = (last: Rung) =>
  `轉咗去另一條路，行到${describeRung(last)}。`;

// The time counts only once the ladder is done
export const announceEnd = (
  ladder: Ladder,
  result: LadderResult,
  time: number,
) => {
  if (ladder.state !== 'done') {
    return `挑戰失敗。答案：${describeRungs(result.route).join('、')}。`;
  }
  const { stepCount, par, isFewest } = result;
  const steps = isFewest
    ? '用咗最少步數'
    : `用咗 ${stepCount} 步，最少 ${par} 步`;
  return `成功完成！${steps}，所需時間 ${sayTime(time)}。`;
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
      '出處：粵拼Ladder。',
    ].join('\n'),
  });
};
