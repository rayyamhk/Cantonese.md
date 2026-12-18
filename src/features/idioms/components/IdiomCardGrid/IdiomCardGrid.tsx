import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { IdiomCard } from './IdiomCard';

type IdiomCardGridProps = {
  idioms: Idiom[];
  isBusy?: boolean;
};

export const IdiomCardGrid = ({
  idioms,
  isBusy = false,
}: IdiomCardGridProps) => (
  <div
    aria-busy={isBusy}
    className="grid w-full grid-cols-2 gap-4 md:grid-cols-4 md:gap-8"
  >
    {idioms.map((idiom) => (
      <IdiomCard key={idiom.id} summary={idiom} />
    ))}
  </div>
);
