// Whether the reader has seen a dialog that opens by itself on a first visit,
// kept in their browser only, so that it does so on that visit alone.

// The key is where the browser keeps it. A reader who has been before may have
// other keys instead, from when there was no dialog.
export const createSeenDialog = (key: string, earlierKeys: string[] = []) => {
  const change = `dialogseen:${key}`;

  // Blocked storage counts as seen, so that a reader whose browser keeps
  // nothing is not shown the dialog on every visit
  const hasSeen = () => {
    try {
      return [key, ...earlierKeys].some(
        (key) => localStorage.getItem(key) !== null,
      );
    } catch {
      return true;
    }
  };

  const markSeen = () => {
    try {
      localStorage.setItem(key, '1');
    } catch {
      return; // Blocked storage, which counts as seen already
    }
    dispatchEvent(new Event(change));
  };

  const subscribe = (onChange: () => void) => {
    // Another tab of the site marked it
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

  return { hasSeen, markSeen, subscribe };
};

export type SeenDialog = ReturnType<typeof createSeenDialog>;
