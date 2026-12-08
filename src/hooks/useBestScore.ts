import { useSyncExternalStore } from 'react';
import type { createBestScore } from '@/lib/bestScore';

// A game's best score, kept up to date as it is saved, here or in another tab.
// The server has no storage, so the page's HTML has no best score.
export const useBestScore = ({
  subscribe,
  read,
}: ReturnType<typeof createBestScore>) =>
  useSyncExternalStore(subscribe, read, () => null);
