// A value kept in the reader's browser only, as text. Storage may be blocked,
// and then read returns its fallback (none by default).

// The key is where the browser keeps it
export const createKeptValue = (key: string) => {
  // One for each value, so a write wakes only what shows it
  const change = `keptvaluechange:${key}`;

  const read = (whenBlocked: string | null = null): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return whenBlocked; // Blocked storage
    }
  };

  // Says whether it could be kept
  const write = (value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      return false; // Blocked storage
    }
    dispatchEvent(new Event(change));
    return true;
  };

  // Says whether it could be removed
  const remove = () => {
    try {
      localStorage.removeItem(key);
    } catch {
      return false; // Blocked storage
    }
    dispatchEvent(new Event(change));
    return true;
  };

  const subscribe = (onChange: () => void) => {
    // Another tab of the site wrote one
    const onWrite = (event: StorageEvent) => {
      if (event.key === key) {
        onChange();
      }
    };
    addEventListener(change, onChange);
    addEventListener('storage', onWrite);
    return () => {
      removeEventListener(change, onChange);
      removeEventListener('storage', onWrite);
    };
  };

  return { read, write, remove, subscribe };
};
