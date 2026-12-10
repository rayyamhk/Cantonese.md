import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { IdiomCard, IdiomCardSkeleton } from './IdiomCard';

type IdiomCardGridProps = {
  idioms: Idiom[] | undefined; // Undefined shows skeletons
  isBusy?: boolean;
};

const SKELETON_COUNT = 8;

export const IdiomCardGrid = ({
  idioms,
  isBusy = !idioms,
}: IdiomCardGridProps) => (
  <div
    aria-busy={isBusy}
    className="grid w-full grid-cols-2 gap-4 md:grid-cols-4 md:gap-8"
  >
    {idioms
      ? idioms.map((idiom) => <IdiomCard key={idiom.id} summary={idiom} />)
      : Array.from({ length: SKELETON_COUNT }).map((_, i) => (
          <IdiomCardSkeleton key={i} />
        ))}
  </div>
);
