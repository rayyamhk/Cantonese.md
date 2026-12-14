// Colours for right place, wrong place and absent in 粵拼Wordle, shared by
// the tiles, the keyboard and the 玩法 dialog so a colour change happens in
// one place.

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
    tile: 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-700 dark:bg-emerald-700',
    key: 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600',
    subtext: 'text-white/85',
    digraph: 'bg-white/60',
    swatch: 'bg-emerald-600 dark:bg-emerald-700',
  },
  present: {
    tile: 'border-amber-500 bg-amber-500 text-white dark:border-amber-600 dark:bg-amber-600',
    key: 'bg-amber-500 text-white hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-500',
    subtext: 'text-white/85',
    digraph: 'bg-white/60',
    swatch: 'bg-amber-500 dark:bg-amber-600',
  },
  absent: {
    tile: 'border-zinc-500 bg-zinc-500 text-white dark:border-zinc-700 dark:bg-zinc-700',
    key: 'bg-zinc-500 text-white hover:bg-zinc-600 dark:bg-zinc-700 dark:hover:bg-zinc-600',
    subtext: 'text-white/85',
    digraph: 'bg-white/60',
    swatch: 'bg-zinc-500 dark:bg-zinc-700',
  },
};
