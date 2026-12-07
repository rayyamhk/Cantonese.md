import { IconArrowsSort } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Container } from '@/components/Container';
import { Pagination } from '@/components/features/pagination';
import { useList } from '@/hooks/useList';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { CardGrid } from './CardGrid';
import { LoadError } from './LoadError';

type EntryListProps<T extends ContentType> = {
  contentType: T;
  firstPage: EntrySummary<T>[];
  entryCount: number;
};

// The cards of a content type, with their order and pages kept in the address
export const EntryList = <T extends ContentType>({
  contentType,
  firstPage,
  entryCount,
}: EntryListProps<T>) => {
  const {
    paginatedEntries,
    hasLoadFailed,
    isRetrying,
    retry,
    sortOptions,
    currentSortOption,
    handleSortOptionChange,
    currentPage,
    totalPages,
    handlePageChange,
  } = useList({ contentType, firstPage, entryCount });

  return (
    <Container>
      <div className="mb-6 flex items-center justify-end gap-2">
        <IconArrowsSort className="text-primary" />
        <Select
          value={currentSortOption}
          onValueChange={handleSortOptionChange}
          items={sortOptions}
        >
          <SelectTrigger aria-label="排序" className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {hasLoadFailed ? (
        <div className="flex flex-col items-center gap-4 py-12">
          <LoadError />
          <Button
            variant="outline"
            onClick={retry}
            disabled={isRetrying}
            focusableWhenDisabled
          >
            再試
          </Button>
        </div>
      ) : (
        <CardGrid contentType={contentType} entries={paginatedEntries} />
      )}
      {totalPages > 1 && (
        <div className="mt-12">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </Container>
  );
};
