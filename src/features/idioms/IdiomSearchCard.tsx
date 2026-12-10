import type { EntrySummary } from '@/configurations/types';

type IdiomSearchCardProps = {
  summary: EntrySummary<'idioms'>;
};

// An idiom among the results of a search
export const IdiomSearchCard = ({ summary }: IdiomSearchCardProps) => (
  <div className="flex min-w-0 flex-1 flex-col gap-1">
    <span className="truncate font-semibold tracking-tight">
      {summary.term}
    </span>
    <span className="text-muted-foreground truncate text-sm">
      {summary.answer}
    </span>
  </div>
);
