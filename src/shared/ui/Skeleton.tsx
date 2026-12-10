import { cn } from '@/shared/lib/utils';

export const Skeleton = ({
  className,
  ...props
}: React.ComponentProps<'div'>) => {
  return (
    <div
      data-slot="skeleton"
      className={cn('bg-muted animate-pulse rounded-2xl', className)}
      {...props}
    />
  );
};
