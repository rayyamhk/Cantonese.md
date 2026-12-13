import { Typography } from '@/components/ui/Typography';
import { TONES } from '@/features/jyutping/components/JyutpingReference';
import type { Teaching } from '@/features/jyutping/lib/warmUp';

type TeachingNoteProps = {
  id: string;
  teaching: Teaching;
  isAnswered: boolean;
};

// What a question of a warm-up teaches, above the surname: the tip and the six
// tones, then once answered, what to remember and other surnames like it. It
// keeps its size, so that the surname does not move.
export const TeachingNote = ({
  id,
  teaching: { spelling, tip, takeaway, others },
  isAnswered,
}: TeachingNoteProps) => (
  <div
    id={id}
    className="flex w-full max-w-md flex-col items-center gap-2 text-center"
  >
    <div className="bg-muted flex w-full flex-col justify-center gap-1 rounded-2xl p-2">
      {/* Two lines on a phone, whether the text needs them or not */}
      <Typography
        variant="label"
        className="flex min-h-10 items-center justify-center leading-5 text-balance"
      >
        {isAnswered ? takeaway : tip}
      </Typography>
      {/* One line, even on the narrowest phones */}
      <Typography
        variant="muted"
        className="text-xs leading-5 min-[360px]:text-sm"
      >
        {isAnswered
          ? `仲有：${others}`
          : TONES.map(({ character, tone }) => `${character}${tone}`).join(' ')}
      </Typography>
    </div>
    <Typography variant="muted" className="text-sm">
      常見拼法：{spelling}
    </Typography>
  </div>
);
