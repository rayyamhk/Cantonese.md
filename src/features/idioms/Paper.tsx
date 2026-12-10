import type { ComponentProps } from 'react';
import { Card } from '@/components/Card';
import { cn } from '@/shared/lib/utils';

// A card printed on paper, with 粵 and 語 in its corners, as idioms are shown.
// The paper is blended with the card colour: unchanged on white, darkened on a dark page.
export const Paper = ({
  className,
  children,
  ...props
}: ComponentProps<typeof Card>) => (
  <Card
    className={cn(
      "relative bg-[url('/assets/card_bg.webp')] bg-cover bg-center bg-no-repeat bg-blend-multiply",
      className,
    )}
    {...props}
  >
    <div
      aria-hidden
      className="absolute top-3 left-3 text-5xl font-bold text-[#9ba597] opacity-20 select-none"
    >
      粵
    </div>
    <div
      aria-hidden
      className="absolute right-3 bottom-3 text-5xl font-bold text-[#9ba597] opacity-20 select-none"
    >
      語
    </div>
    {children}
  </Card>
);
