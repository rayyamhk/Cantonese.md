import { IconInfoCircle } from '@tabler/icons-react';
import { Typography } from '@/components/ui/Typography';
import { cn } from '@/lib/utils';

// Wherever to-jyutping's readings show: it picks one reading for each
// character from its context, and gets some wrong, most often for characters
// with more than one reading. 關於我哋 credits it.
export const JyutpingAccuracyNote = ({ className }: { className?: string }) => (
  <Typography
    variant="muted"
    as="div"
    role="note"
    className={cn('flex items-start gap-2', className)}
  >
    {/* One line tall, so the icon sits in the middle of the first line */}
    <span className="flex h-lh shrink-0 items-center">
      <IconInfoCircle aria-hidden className="size-4" />
    </span>
    <span>粵拼係程式自動整嘅，未必全啱，多音字要特別留意。</span>
  </Typography>
);
