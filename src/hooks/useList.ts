import { useRouter, type NextRouter } from 'next/router';
import { getPage, getTotalPages, type EntryOrder } from '@/lib/entrySelection';
import type { ContentType } from '@/configurations/registry';
import type { ListPageProps } from '@/configurations/routeHandlers';
import { useEntrySummaries } from './useEntrySummaries';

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

export const useList = <T extends ContentType>({
  contentType,
  firstPage,
  entryCount,
}: ListPageProps<T> & { contentType: T }) => {
  const router = useRouter();
  const { state, retry } = useEntrySummaries(contentType);
  const summaries = state.status === 'ready' ? state.summaries : undefined;

  const totalPages = getTotalPages(summaries?.length ?? entryCount);

  const { order, page } = parseListOptionsFromQuery(
    router.isReady ? router.query : {},
    totalPages,
  );

  // The page already holds these entries, so they never wait for the query
  const isFirstPage = order === DEFAULT_ORDER && page === DEFAULT_PAGE;

  const paginatedEntries = isFirstPage
    ? firstPage
    : summaries && getPage(summaries, { order, page });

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
    paginatedEntries, // Undefined until they are loaded
    // Only the entries that the page does not already hold can fail to load
    hasLoadFailed: !paginatedEntries && state.status === 'failed',
    isRetrying: state.status === 'failed' && state.isRetrying,
    retry: () => void retry(),
    sortOptions: SORT_OPTIONS,
    currentSortOption: order,
    handleSortOptionChange,
    currentPage: page,
    totalPages,
    handlePageChange,
  };
};
