import { Fragment } from 'react';
import type { EntrySummary } from '@/configurations/types';
import type { ContentType } from '@/configurations/registry';
import { renderers } from '@/configurations/renderers';

type CardGridProps<T extends ContentType> = {
  contentType: T;
  entries: EntrySummary<T>[];
  isBusy?: boolean;
};

export const CardGrid = <T extends ContentType>({
  contentType,
  entries,
  isBusy,
}: CardGridProps<T>) => {
  const renderer = renderers[contentType];
  return (
    <div
      aria-busy={isBusy}
      className="grid w-full grid-cols-2 gap-4 md:grid-cols-4 md:gap-8"
    >
      {entries.length > 0
        ? entries.map((entry) => (
            <Fragment key={entry.id}>{renderer.renderCard(entry)}</Fragment>
          ))
        : Array.from({ length: 4 }).map((_, i) => (
            <Fragment key={i}>{renderer.renderCardSkeleton()}</Fragment>
          ))}
    </div>
  );
};
