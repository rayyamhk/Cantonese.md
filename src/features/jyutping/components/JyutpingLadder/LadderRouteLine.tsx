import { Typography } from '@/components/ui/Typography';
import type { Rung } from '@/features/jyutping/lib/jyutpingLadder';

type LadderRouteLineProps = {
  route: Rung[]; // From the last step, without it
};

// For development only: a shortest route from the last step, so that a ladder
// can be played to any end without working one out. Its words stay here, not
// in ladderMessages.ts, as no reader sees them.
export const LadderRouteLine = ({ route }: LadderRouteLineProps) => (
  <Typography variant="muted" className="text-center text-xs">
    {route.length > 0
      ? `開發模式・最短路線：${route
          .map(({ character, syllable }) => `${character} ${syllable}`)
          .join(' → ')}`
      : '開發模式・由呢度冇常用路線'}
  </Typography>
);
