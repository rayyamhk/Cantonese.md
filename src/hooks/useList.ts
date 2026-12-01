import { useRouter, type NextRouter } from 'next/router';
import { getPage, getTotalPages, type EntryOrder } from '@/lib/entrySelection';
import type { EntrySummary } from '@/configurations/types';
import type { ContentType } from '@/configurations/registry';

type SortOption = {
  label: string;
  value: EntryOrder;
};

const SORT_OPTIONS: SortOption[] = [
  { label: '由新到舊', value: 'newest' },
  { label: '由舊到新', value: 'oldest' },
  { label: '粵拼 (A-Z)', value: 'jyutping-asc' },
  { label: '粵拼 (Z-A)', value: 'jyutping-desc' },
];

const DEFAULT_ORDER: EntryOrder = 'newest';
const DEFAULT_PAGE = 1;

const parseListOptionsFromQuery = (
  query: NextRouter['query'],
  totalPages: number,
) => {
  const sortOption = SORT_OPTIONS.find(({ value }) => value === query['sort']);
  const page = Number(query['page']);
  const isPageValid = Number.isInteger(page) && page > 0 && page <= totalPages;

  return {
    order: sortOption?.value ?? DEFAULT_ORDER,
    page: isPageValid ? page : DEFAULT_PAGE,
  };
};

export const useList = <T extends ContentType>(entries: EntrySummary<T>[]) => {
  const router = useRouter();

  const totalPages = getTotalPages(entries.length);

  const { order, page } = parseListOptionsFromQuery(
    router.isReady ? router.query : {},
    totalPages,
  );

  const handleSortOptionChange = (value: EntryOrder | null) => {
    if (value === null) return;

    const { ...queryParams } = router.query;
    delete queryParams['sort'];
    delete queryParams['page'];

    const query =
      value === DEFAULT_ORDER ? queryParams : { ...queryParams, sort: value };

    router.replace({ pathname: router.pathname, query }, undefined, {
      shallow: true,
    });
  };

  const handlePageChange = (newPage: number) => {
    if (
      newPage < 1 ||
      newPage > totalPages ||
      newPage === page ||
      !Number.isInteger(newPage)
    ) {
      return;
    }

    const { ...queryParams } = router.query;
    delete queryParams['page'];

    const query =
      newPage === DEFAULT_PAGE
        ? queryParams
        : { ...queryParams, page: newPage };

    router.replace({ pathname: router.pathname, query }, undefined, {
      shallow: true,
    });
  };

  return {
    paginatedEntries: getPage(entries, { order, page }),
    sortOptions: SORT_OPTIONS,
    currentSortOption: order,
    handleSortOptionChange,
    currentPage: page,
    totalPages,
    handlePageChange,
  };
};
