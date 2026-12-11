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
    <span className="flex h-[1lh] shrink-0 items-center">
      <IconInfoCircle aria-hidden className="size-4" />
    </span>
    <span>粵拼由程式自動生成，未必完全準確，多音字尤其要留意。</span>
  </Typography>
);
