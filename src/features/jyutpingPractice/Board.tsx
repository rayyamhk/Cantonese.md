import type { ReactNode } from 'react';
import { Card } from '@/components/Card';
import { cn } from '@/shared/lib/utils';

// The same size whatever it shows, so that nothing below it moves. Just tall
// enough for a phrase answered wrong, which shows two lines under it.
export const Board = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto flex h-[21rem] max-w-2xl flex-col md:h-[22rem]">
    {children}
  </div>
);

// The card that fills the board, shaded towards the bottom, so that the board
// stands out from the page
export const BoardCard = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => (
  <Board>
    <Card
      className={cn('from-card to-muted/60 h-full bg-linear-to-b', className)}
    >
      {children}
    </Card>
  </Board>
);
