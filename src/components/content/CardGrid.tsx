import { Fragment, type ComponentType } from 'react';

// The card that a list of entries shows for each of them, and while they load
export type Cards<S> = {
  Card: ComponentType<{ summary: S }>;
  CardSkeleton: ComponentType;
};

type CardGridProps<S extends { id: string }> = {
  cards: Cards<S>;
  entries: S[] | undefined; // Undefined shows skeletons
  isBusy?: boolean;
};

const SKELETON_COUNT = 8;

export const CardGrid = <S extends { id: string }>({
  cards: { Card, CardSkeleton },
  entries,
  isBusy = !entries,
}: CardGridProps<S>) => (
  <div
    aria-busy={isBusy}
    className="grid w-full grid-cols-2 gap-4 md:grid-cols-4 md:gap-8"
  >
    {entries
      ? entries.map((entry) => <Card key={entry.id} summary={entry} />)
      : Array.from({ length: SKELETON_COUNT }).map((_, i) => (
          <Fragment key={i}>
            <CardSkeleton />
          </Fragment>
        ))}
  </div>
);
