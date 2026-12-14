// The best score of a game, kept in the reader's browser only. Storage may be
// blocked or hold anything, and then there is no best score.

import { ROUND_LENGTH } from '@/features/games/lib/round';
import { createKeptValue } from '@/lib/keptValue';

// The key is where the game keeps its best score in the browser
export const createBestScore = (key: string) => {
  const kept = createKeptValue(key);

  const read = (): number | null => {
    const saved = kept.read();
    const score = Number(saved);
    return saved && /^\d+$/.test(saved) && score <= ROUND_LENGTH ? score : null;
  };

  // Saves a score that beats the saved one, or the first. Says whether it is a
  // new best: a first score of 0 is saved, but is no feat.
  const save = (score: number) => {
    const best = read();
    if (best !== null && score <= best) {
      return false;
    }
    // Where the storage is blocked, there is still no best score
    return kept.write(String(score)) && (best !== null || score > 0);
  };

  return { read, save, subscribe: kept.subscribe };
};
