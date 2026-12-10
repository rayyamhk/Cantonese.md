import type { ComponentProps } from 'react';
import { Badge } from '@/components/Badge';
import { cn } from '@/shared/lib/utils';

// A badge for a feat, such as a streak or a new best score
export const FeatBadge = ({
  className,
  ...props
}: ComponentProps<typeof Badge>) => (
  <Badge
    className={cn(
      'bg-amber-500/15 font-semibold text-amber-700 dark:text-amber-300',
      className,
    )}
    {...props}
  />
);

// Right answers in a row, from two. The game puts it where it fits.
export const StreakBadge = ({
  streak,
  className,
}: {
  streak: number;
  className?: string;
}) =>
  streak >= 2 && (
    // A new key for each count, so that it pops again
    <FeatBadge
      key={streak}
      className={cn('motion-safe:animate-pop', className)}
    >
      {`連中 ${streak} 題 🔥`}
    </FeatBadge>
  );
