// Colours for right place, wrong place and absent in Jyutdle, shared by
// the tiles, the keyboard and the 玩法 dialog so a colour change happens in
// one place. Every foreground/background pair meets WCAG AA (≥ 4.5:1) in both
// light and dark mode, including hover states and small tone marks.

import {
  RULED_OUT_KEY_CLASS_NAME,
  type ToneMark,
} from '@/features/jyutping/components/JyutpingToneRow';
import type { TileStatus } from '@/features/jyutping/lib/jyutdle';

type StatusColours = {
  tile: string;
  key: string;
  subtext: string;
  digraph: string;
  swatch: string;
};

export const jyutdleStatusColours: Record<TileStatus, StatusColours> = {
  correct: {
    tile: 'border-emerald-700 bg-emerald-700 text-white',
    key: 'bg-emerald-700 text-white hover:bg-emerald-800',
    subtext: 'text-white',
    digraph: 'bg-white/75',
    swatch: 'bg-emerald-700',
  },
  present: {
    tile: 'border-amber-400 bg-amber-400 text-zinc-950',
    key: 'bg-amber-400 text-zinc-950 hover:bg-amber-300',
    subtext: 'text-zinc-950',
    digraph: 'bg-zinc-950/60',
    swatch: 'bg-amber-400',
  },
  absent: {
    tile: 'border-zinc-600 bg-zinc-600 text-white dark:border-zinc-700 dark:bg-zinc-700',
    key: RULED_OUT_KEY_CLASS_NAME,
    subtext: 'text-white',
    digraph: 'bg-white/75',
    swatch: 'bg-zinc-600 dark:bg-zinc-700',
  },
};

const toneStatusLabels: Record<TileStatus, string> = {
  correct: '聲調正確',
  present: '同組聲調',
  absent: '唔係呢組聲調',
};

// How the keyboards mark each tone, from the keyboard's statuses
export const getJyutdleToneMark =
  (statuses: Record<string, TileStatus>) =>
  (tone: number): ToneMark | undefined => {
    const status = statuses[String(tone)];
    if (!status) {
      return undefined;
    }
    const { key, subtext } = jyutdleStatusColours[status];
    return {
      label: toneStatusLabels[status],
      keyClassName: key,
      subtextClassName: subtext,
    };
  };
