// The best score of a game, kept in the reader's browser only. Storage may be
// blocked or hold anything, and then there is no best score.

type BestScoreOptions = {
  // Where the game keeps its best score in the browser
  key: string;
  // The most a round can score
  roundLength: number;
};

export const createBestScore = ({ key, roundLength }: BestScoreOptions) => {
  // One for each game, so a save wakes only that game
  const change = `bestscorechange:${key}`;

  const read = (): number | null => {
    try {
      const saved = localStorage.getItem(key);
      const score = Number(saved);
      return saved && /^\d+$/.test(saved) && score <= roundLength
        ? score
        : null;
    } catch {
      return null; // Blocked storage
    }
  };

  // Saves a score that beats the saved one, or the first. Says whether it is a
  // new best: a first score of 0 is saved, but is no feat.
  const save = (score: number) => {
    const best = read();
    if (best !== null && score <= best) {
      return false;
    }
    try {
      localStorage.setItem(key, String(score));
    } catch {
      return false; // Blocked storage, so there is still no best score
    }
    dispatchEvent(new Event(change));
    return best !== null || score > 0;
  };

  const subscribe = (onChange: () => void) => {
    // Another tab of the site saved one
    const onSave = (event: StorageEvent) => {
      if (event.key === key) {
        onChange();
      }
    };
    addEventListener(change, onChange);
    addEventListener('storage', onSave);
    return () => {
      removeEventListener(change, onChange);
      removeEventListener('storage', onSave);
    };
  };

  return { read, save, subscribe };
};
