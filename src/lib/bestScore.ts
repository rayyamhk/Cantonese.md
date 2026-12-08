// The best score of the guessing game, kept in the reader's browser only. Storage
// may be blocked or hold anything, and then there is no best score.

import { ROUND_LENGTH } from '@/lib/guessingGame';

const KEY = 'guess-best-score';
const CHANGE = 'bestscorechange';

export const readBestScore = (): number | null => {
  try {
    const saved = localStorage.getItem(KEY);
    const score = Number(saved);
    return saved && /^\d+$/.test(saved) && score <= ROUND_LENGTH ? score : null;
  } catch {
    return null; // Blocked storage
  }
};

// Saves a score that beats the saved one, or the first. Says whether it is a new
// best: a first score of 0 is saved, but is no feat.
export const saveBestScore = (score: number) => {
  const best = readBestScore();
  if (best !== null && score <= best) {
    return false;
  }
  try {
    localStorage.setItem(KEY, String(score));
  } catch {
    return false; // Blocked storage, so there is still no best score
  }
  dispatchEvent(new Event(CHANGE));
  return best !== null || score > 0;
};

export const subscribeToBestScore = (onChange: () => void) => {
  // Another tab of the site saved one
  const onSave = (event: StorageEvent) => {
    if (event.key === KEY) {
      onChange();
    }
  };
  addEventListener(CHANGE, onChange);
  addEventListener('storage', onSave);
  return () => {
    removeEventListener(CHANGE, onChange);
    removeEventListener('storage', onSave);
  };
};
