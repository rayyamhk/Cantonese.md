import { Fragment } from 'react';
import type { ContentType } from '@/configurations/registry';
import { renderers } from '@/configurations/renderers';
import type { EntrySummary } from '@/configurations/types';

type CardGridProps<T extends ContentType> = {
  contentType: T;
  entries: EntrySummary<T>[] | undefined; // Undefined shows skeletons
  isBusy?: boolean;
};

const SKELETON_COUNT = 8;

export const CardGrid = <T extends ContentType>({
  contentType,
  entries,
  isBusy = !entries,
}: CardGridProps<T>) => {
  const renderer = renderers[contentType];
  return (
    <div
      aria-busy={isBusy}
      className="grid w-full grid-cols-2 gap-4 md:grid-cols-4 md:gap-8"
    >
      {entries
        ? entries.map((entry) => (
            <Fragment key={entry.id}>{renderer.renderCard(entry)}</Fragment>
          ))
        : Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <Fragment key={i}>{renderer.renderCardSkeleton()}</Fragment>
          ))}
    </div>
  );
};
