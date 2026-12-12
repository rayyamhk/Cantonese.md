// The day of the last ladder the reader finished, done or given up, such as
// 2026-12-11. It is all that 粵拼Ladder keeps of a ladder, in their browser
// only, so there is little to carry over when the game changes.

const key = 'jyutping-ladder:finished';

export const getFinishedDay = () => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Blocked storage: the day's ladder starts over
  }
};

export const markFinished = (day: string) => {
  try {
    localStorage.setItem(key, day);
  } catch {
    // Blocked storage, which keeps nothing
  }
};
