import { useSyncExternalStore } from 'react';
import { Typography } from '@/components/ui/Typography';
import {
  readRecords,
  subscribeToRecords,
} from '@/features/jyutping/lib/ladderRecords';

// The reader's ladder records, once they have done one. Kept up to date as
// they are saved, here or in another tab. The server has no storage, so the
// page's HTML has none.
export const LadderRecordsLine = () => {
  const records = useSyncExternalStore(
    subscribeToRecords,
    readRecords,
    () => null,
  );
  if (!records || records.done === 0) {
    return null;
  }
  return (
    <Typography variant="muted" className="text-center">
      完成 {records.done} 條・最少步數 {records.fewest} 條
    </Typography>
  );
};
