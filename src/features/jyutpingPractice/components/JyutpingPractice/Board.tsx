import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

// The same size whatever it shows, so that nothing below it moves. Just tall
// enough for a phrase answered wrong with two lines under it. It grows only for
// an answer with more, and for what a phrase means. A taller one has room for what a warm-up
// teaches, with three lines under the phrase.
export const Board = ({
  isTall = false,
  children,
}: {
  isTall?: boolean;
  children: ReactNode;
}) => (
  <div className={cn('mx-auto flex max-w-2xl flex-col', minHeight(isTall))}>
    {children}
  </div>
);

const minHeight = (isTall: boolean) =>
  isTall
    ? 'min-h-[31.75rem] md:min-h-[33.75rem]'
    : 'min-h-[23.5rem] md:min-h-[24.5rem]';

// The card that fills the board, shaded towards the bottom, so that the board
// stands out from the page. The footer goes below the size of the board, so that
// it moves nothing above it.
export const BoardCard = ({
  isTall = false,
  className,
  footer,
  children,
}: {
  isTall?: boolean;
  className?: string;
  footer?: ReactNode;
  children: ReactNode;
}) => (
  <Board isTall={isTall}>
    <Card className="from-card to-muted/60 flex-1 gap-0 bg-linear-to-b py-0">
      <div
        className={cn(
          'flex flex-1 flex-col gap-6 py-6',
          minHeight(isTall),
          className,
        )}
      >
        {children}
      </div>
      {footer}
    </Card>
  </Board>
);
