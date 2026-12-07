import type React from 'react';
import {
  IdiomCard,
  IdiomCardSkeleton,
} from '@/components/features/content/IdiomCard';
import { type ContentType } from './registry';
import type { EntrySummary } from './types';

// What shared components need from every content type. A page that belongs to
// one content type renders its own parts itself.
type Renderer = {
  [K in ContentType]: {
    renderCard: (summary: EntrySummary<K>) => React.ReactNode;
    renderCardSkeleton: () => React.ReactNode;
    renderSearchCard: (summary: EntrySummary<K>) => React.ReactNode;
    renderSuggestionsTitle: () => string;
    renderSuggestionsSubtitle: () => string;
  };
};

export const renderers: Renderer = {
  idioms: {
    renderCard: (summary) => <IdiomCard summary={summary} />,
    renderCardSkeleton: () => <IdiomCardSkeleton />,
    renderSearchCard: (summary) => (
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-semibold tracking-tight">
          {summary.term}
        </span>
        <span className="text-muted-foreground truncate text-sm">
          {summary.answer}
        </span>
      </div>
    ),
    renderSuggestionsTitle: () => '歇後語',
    renderSuggestionsSubtitle: () => '細味歇後語，感受粵語嘅智慧同幽默。',
  },
};
