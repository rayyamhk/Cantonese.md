// What Jyutdle keeps on the reader's device, named in one place for the game
// and its 玩法 dialog

import { getKeys } from '@/features/games/lib/dailyGame';

export const jyutdleKeeping = { id: 'jyutdle', saves: 'everyMove' } as const;

export const jyutdleKeys = getKeys(jyutdleKeeping);
