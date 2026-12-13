import { useSyncExternalStore } from 'react';
import type { SeenDialog } from '@/features/jyutping/lib/seenDialog';

// Whether a dialog has been seen, kept up to date. The build cannot know
// whether the reader has been, so the page's HTML opens nothing.
export const useHasSeen = ({ subscribe, hasSeen }: SeenDialog) =>
  useSyncExternalStore(subscribe, hasSeen, () => true);
