// Spoiler-free share text and error-report link for Jyutdle.

import { addresses, githubAddresses } from '@/lib/addresses';
import { siteName } from '@/lib/pageSeo';
import { describeDate } from './dailySchedule';
import {
  JYUTDLE_MAX_GUESSES,
  type JyutdleState,
  type TileStatus,
} from './jyutdle';
import type { JyutdleTarget } from './jyutdleSchedule';

const SHARE_SQUARES: Record<TileStatus, string> = {
  correct: '🟩',
  present: '🟨',
  absent: '⬜',
};

export const getJyutdleShareText = (day: string, state: JyutdleState) => {
  const score =
    state.status === 'won'
      ? `${state.guesses.length}/${JYUTDLE_MAX_GUESSES}`
      : `X/${JYUTDLE_MAX_GUESSES}`;
  const grid = state.guesses.map(({ tiles }) =>
    tiles.map(({ status }) => SHARE_SQUARES[status]).join(''),
  );

  const scoreLine = state.assisted
    ? `${describeDate(day)}・${score}・輔助`
    : `${describeDate(day)}・${score}`;

  return [
    `粵拼Jyutdle | ${siteName}`,
    scoreLine,
    ...grid,
    addresses.jyutdle.shareUrl,
  ].join('\n');
};

export const getJyutdleReportUrl = (target: JyutdleTarget) =>
  githubAddresses.newIssue({
    template: 'jyutping_error.md',
    title: `粵拼錯誤：${target.character} ${target.syllable}`,
    body: [
      `顯示嘅粵拼：${target.character} ${target.syllable}，`,
      '正確嘅粵拼：，',
      '出處：Jyutdle。',
    ].join('\n'),
  });
