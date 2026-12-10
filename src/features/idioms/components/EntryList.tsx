import { IconArrowsSort } from '@tabler/icons-react';
import { Container } from '@/components/Container';
import { LoadFailure } from '@/components/LoadFailure';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { useList } from '@/features/idioms/hooks/useList';
import {
  entryOrders,
  type EntryOrder,
} from '@/features/idioms/lib/entrySelection';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { CardGrid, type Cards } from './CardGrid';
import { Pagination } from './Pagination';

type EntryListProps = {
  cards: Cards<Idiom>;
  firstPage: Idiom[];
  entryCount: number;
};

const orderLabels: Record<EntryOrder, string> = {
  newest: '由新到舊',
  oldest: '由舊到新',
  'jyutping-asc': '粵拼 (A-Z)',
  'jyutping-desc': '粵拼 (Z-A)',
};

const orderOptions = entryOrders.map((value) => ({
  value,
  label: orderLabels[value],
}));

// The cards of the idioms, with their order and pages kept in the address
export const EntryList = ({ cards, firstPage, entryCount }: EntryListProps) => {
  const { entries, failure, order, setOrder, page, setPage, totalPages } =
    useList({ firstPage, entryCount });

  return (
    <Container>
      <div className="mb-6 flex items-center justify-end gap-2">
        <IconArrowsSort className="text-primary" />
        <Select
          value={order}
          onValueChange={(value) => value && setOrder(value)}
          items={orderOptions}
        >
          <SelectTrigger aria-label="排序" className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {orderOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {failure ? (
        <div className="flex flex-col items-center gap-4 py-12">
          <LoadFailure {...failure} />
        </div>
      ) : (
        <CardGrid cards={cards} entries={entries} />
      )}
      {totalPages > 1 && (
        <div className="mt-12">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </Container>
  );
};
