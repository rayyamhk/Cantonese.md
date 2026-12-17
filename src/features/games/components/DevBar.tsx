import { IconRefresh } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';

type DevBarProps = {
  hint?: string;
  onReplay: () => void;
};

// For development only: shows a dev hint (such as the answer or shortest route)
// alongside a replay button under a daily game's board. Callers gate rendering
// with `process.env.NODE_ENV === 'development'` so production builds drop it.
export const DevBar = ({ hint, onReplay }: DevBarProps) => (
  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
    {hint && (
      <Typography variant="muted" className="text-center text-xs">
        {hint}
      </Typography>
    )}
    <Button
      variant="ghost"
      size="xs"
      onClick={onReplay}
      className="text-muted-foreground"
    >
      <IconRefresh data-icon="inline-start" aria-hidden />
      重玩
    </Button>
  </div>
);
