// Opens a dialog by itself on a first visit, and keeps that it has been seen in
// the reader's browser only. A reader who has been before may have earlier keys
// instead, from when there was no dialog.

import { useMemo, useState, useSyncExternalStore } from 'react';
import { createKeptValue } from '@/lib/keptValue';

const SEEN = '1';

const createStore = (key: string, earlierKeys: readonly string[]) => {
  const primary = createKeptValue(key);
  const entries = [primary, ...earlierKeys.map(createKeptValue)];

  // Blocked storage counts as seen, so that a reader whose browser keeps
  // nothing is not shown the dialog on every visit
  const hasSeen = () => entries.some((entry) => entry.read(SEEN) !== null);

  const markSeen = () => {
    primary.write(SEEN);
  };

  const subscribe = (onChange: () => void) => {
    const stops = entries.map((entry) => entry.subscribe(onChange));
    return () => stops.forEach((stop) => stop());
  };

  return { hasSeen, markSeen, subscribe };
};

// The build cannot know whether the reader has been, so the page's HTML opens
// nothing. Once closed, it stays closed for this visit even where storage is
// full, and can still be opened again.
export const useFirstVisitDialog = (
  key: string,
  earlierKeys: readonly string[] = [],
) => {
  const earlierList = earlierKeys.join('\0');
  const store = useMemo(
    () => createStore(key, earlierList ? earlierList.split('\0') : []),
    [key, earlierList],
  );
  const hasSeen = useSyncExternalStore(
    store.subscribe,
    store.hasSeen,
    () => true,
  );
  // Until the reader opens or closes it. Keeps it closed even where the
  // browser could not write to storage.
  const [isOpen, setIsOpen] = useState<boolean | null>(null);

  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      store.markSeen();
    }
  };

  return { open: isOpen ?? !hasSeen, onOpenChange };
};
