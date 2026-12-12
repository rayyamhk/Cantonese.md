// Whether the reader has seen how 粵拼Ladder is played, kept in their browser
// only, so that the instructions open by themselves on a first visit alone.

const key = 'jyutping-ladder:instructions-seen';
const change = 'ladderinstructionsseen';

// Blocked storage counts as seen, so that a reader whose browser keeps
// nothing is not shown them on every visit
export const hasSeenInstructions = () => {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return true;
  }
};

export const markInstructionsSeen = () => {
  try {
    localStorage.setItem(key, '1');
  } catch {
    return; // Blocked storage, which counts as seen already
  }
  dispatchEvent(new Event(change));
};

export const subscribeToInstructions = (onChange: () => void) => {
  // Another tab of the site marked them
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) {
      onChange();
    }
  };
  addEventListener(change, onChange);
  addEventListener('storage', onStorage);
  return () => {
    removeEventListener(change, onChange);
    removeEventListener('storage', onStorage);
  };
};
