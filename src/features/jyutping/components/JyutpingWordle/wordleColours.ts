// Colours for right place, wrong place and absent in 粵拼Wordle, shared by
// the tiles, the keyboard and the 玩法 dialog so a colour change happens in
// one place. Every foreground/background pair meets WCAG AA (≥ 4.5:1) in both
// light and dark mode, including hover states and small tone marks.

import type { TileStatus } from '@/features/jyutping/lib/jyutpingWordle';

type StatusColours = {
  tile: string;
  key: string;
  subtext: string;
  digraph: string;
  swatch: string;
};

export const wordleStatusColours: Record<TileStatus, StatusColours> = {
  correct: {
    tile: 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-700 dark:bg-emerald-700',
    key: 'bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-800',
    subtext: 'text-white',
    digraph: 'bg-white/75',
    swatch: 'bg-emerald-700',
  },
  present: {
    tile: 'border-amber-400 bg-amber-400 text-zinc-950 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950',
    key: 'bg-amber-400 text-zinc-950 hover:bg-amber-300 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300',
    subtext: 'text-zinc-950',
    digraph: 'bg-zinc-950/60',
    swatch: 'bg-amber-400',
  },
  absent: {
    tile: 'border-zinc-600 bg-zinc-600 text-white dark:border-zinc-700 dark:bg-zinc-700',
    key: 'bg-zinc-600 text-white hover:bg-zinc-700 dark:bg-zinc-700 dark:hover:bg-zinc-600',
    subtext: 'text-white',
    digraph: 'bg-white/75',
    swatch: 'bg-zinc-600 dark:bg-zinc-700',
  },
};
