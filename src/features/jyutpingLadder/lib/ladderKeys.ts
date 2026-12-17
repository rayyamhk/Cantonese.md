// What 粵拼Ladder keeps on the reader's device, named in one place for the game
// and its 玩法 dialog

import { getKeys } from '@/features/games/lib/dailyGame';

export const ladderKeeping = {
  id: 'jyutping-ladder',
  saves: 'onceOver',
} as const;

export const ladderKeys = getKeys(ladderKeeping);
