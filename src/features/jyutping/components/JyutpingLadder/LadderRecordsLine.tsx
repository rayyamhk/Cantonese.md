import { Typography } from '@/components/ui/Typography';
import type { LadderRecords } from '@/features/jyutping/lib/ladderRecords';

// The reader's ladder records on this visit, once they have done one
export const LadderRecordsLine = ({ done, fewest }: LadderRecords) => {
  if (done === 0) {
    return null;
  }
  return (
    <Typography variant="muted" className="text-center">
      完成 {done} 條・最少步數 {fewest} 條
    </Typography>
  );
};
