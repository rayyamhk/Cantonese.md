// Spoiler-free share text and error-report link for 粵拼Wordle.

import { addresses, githubAddresses } from '@/lib/addresses';
import { siteName } from '@/lib/pageSeo';
import { describeDate } from './dailySchedule';
import {
  type TileStatus,
  WORDLE_MAX_GUESSES,
  type WordleState,
} from './jyutpingWordle';
import type { WordleTarget } from './wordleSchedule';

const SHARE_SQUARES: Record<TileStatus, string> = {
  correct: '🟩',
  present: '🟨',
  absent: '⬜',
};

export const getWordleShareText = (day: string, state: WordleState) => {
  const score =
    state.status === 'won'
      ? `${state.guesses.length}/${WORDLE_MAX_GUESSES}`
      : `X/${WORDLE_MAX_GUESSES}`;
  const grid = state.guesses.map(({ tiles }) =>
    tiles.map(({ status }) => SHARE_SQUARES[status]).join(''),
  );

  return [
    `粵拼Wordle | ${siteName}`,
    `${describeDate(day)}・${score}`,
    ...grid,
    addresses.jyutpingWordle.shareUrl,
  ].join('\n');
};

export const getWordleReportUrl = (target: WordleTarget) =>
  githubAddresses.newIssue({
    template: 'jyutping_error.md',
    title: `粵拼錯誤：${target.character} ${target.syllable}`,
    body: [
      `顯示嘅粵拼：${target.character} ${target.syllable}，`,
      '正確嘅粵拼：，',
      '出處：粵拼Wordle。',
    ].join('\n'),
  });
