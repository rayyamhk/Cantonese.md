import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

// The same size whatever it shows, so that nothing below it moves. Just tall
// enough for a phrase answered wrong with two lines under it. It grows only for
// an answer with more.
export const Board = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto flex min-h-[21rem] max-w-2xl flex-col md:min-h-[22rem]">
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
      className={cn('from-card to-muted/60 flex-1 bg-linear-to-b', className)}
    >
      {children}
    </Card>
  </Board>
);
