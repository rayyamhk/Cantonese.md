import { IconArrowsSort } from '@tabler/icons-react';
import { Container } from '@/components/Container';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { useList } from '@/hooks/useList';
import { entryOrders, type EntryOrder } from '@/lib/entrySelection';
import { CardGrid, type Cards } from './CardGrid';
import { LoadFailure } from './LoadFailure';
import { Pagination } from './Pagination';

type EntryListProps<T extends ContentType> = {
  contentType: T;
  cards: Cards<EntrySummary<T>>;
  firstPage: EntrySummary<T>[];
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

// The cards of a content type, with their order and pages kept in the address
export const EntryList = <T extends ContentType>({
  contentType,
  cards,
  firstPage,
  entryCount,
}: EntryListProps<T>) => {
  const { entries, failure, order, setOrder, page, setPage, totalPages } =
    useList({ contentType, firstPage, entryCount });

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
