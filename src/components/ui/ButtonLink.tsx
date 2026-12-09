import type { VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { buttonVariants } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { cn } from '@/lib/utils';

// A link that looks like a button. Readers are told that it leads somewhere,
// which a button rendered as a link would not tell them.
export const ButtonLink = ({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>) => (
  <Link
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
  />
);
