import { IconInfoCircle } from '@tabler/icons-react';
import { Typography } from '@/components/ui/Typography';
import { cn } from '@/lib/utils';

// Wherever to-jyutping's readings show: it picks one reading for each
// character from its context, and gets some wrong, most often for characters
// with more than one reading. 關於我哋 credits it.
export const JyutpingAccuracyNote = ({ className }: { className?: string }) => (
  <div
    className={cn('text-muted-foreground flex items-start gap-2', className)}
  >
    <IconInfoCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
    <Typography variant="muted">
      <span className="text-foreground font-medium">註：</span>
      <span>粵拼由程式自動生成，未必完全準確，多音字尤其要留意。</span>
    </Typography>
  </div>
);
