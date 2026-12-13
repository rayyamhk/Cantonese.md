import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

// The same size whatever it shows, so that nothing below it moves. Just tall
// enough for a phrase answered wrong with two lines under it. It grows only for
// an answer with more. A taller one has room for what a warm-up
// teaches, with three lines under the phrase.
export const Board = ({
  isTall = false,
  children,
}: {
  isTall?: boolean;
  children: ReactNode;
}) => (
  <div
    className={cn(
      'mx-auto flex max-w-2xl flex-col',
      isTall
        ? 'min-h-[29.25rem] md:min-h-[31.25rem]'
        : 'min-h-[21rem] md:min-h-[22rem]',
    )}
  >
    {children}
  </div>
);

// The card that fills the board, shaded towards the bottom, so that the board
// stands out from the page
export const BoardCard = ({
  isTall,
  className,
  children,
}: {
  isTall?: boolean;
  className?: string;
  children: ReactNode;
}) => (
  <Board isTall={isTall}>
    <Card
      className={cn('from-card to-muted/60 flex-1 bg-linear-to-b', className)}
    >
      {children}
    </Card>
  </Board>
);
