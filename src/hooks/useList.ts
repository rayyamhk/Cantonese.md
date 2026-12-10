import { useRouter } from 'next/router';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { getPage, getTotalPages, type EntryOrder } from '@/lib/entrySelection';
import {
  changeListAddress,
  defaultListAddress,
  readListAddress,
} from '@/lib/listAddress';
import { useEntrySummaries } from './useEntrySummaries';

type UseListOptions<T extends ContentType> = {
  contentType: T;
  firstPage: EntrySummary<T>[]; // What the page's HTML holds
  entryCount: number;
};

// The entries of a list page, in the order and on the page its address asks for
export const useList = <T extends ContentType>({
  contentType,
  firstPage,
  entryCount,
}: UseListOptions<T>) => {
  const router = useRouter();
  const { state, retry } = useEntrySummaries(contentType);
  const summaries = state.status === 'ready' ? state.summaries : undefined;

  const totalPages = getTotalPages(summaries?.length ?? entryCount);
  // Until the router knows the address, the page shows what its HTML holds
  const query = router.isReady ? router.query : {};
  const { order, page } = readListAddress(query, totalPages);

  // The page already holds these entries, so they never wait for the query
  const isFirstPage =
    order === defaultListAddress.order && page === defaultListAddress.page;
  const entries = isFirstPage
    ? firstPage
    : summaries && getPage(summaries, { order, page });

  const change = (change: { order: EntryOrder } | { page: number }) => {
    const next = changeListAddress(query, totalPages, change);
    if (next) {
      router.replace({ pathname: router.pathname, query: next }, undefined, {
        shallow: true,
      });
    }
  };

  return {
    entries, // Undefined until they are loaded
    // Only the entries that the page does not already hold can fail to load
    failure:
      !entries && state.status === 'failed'
        ? { isRetrying: state.isRetrying, retry: () => void retry() }
        : null,
    order,
    setOrder: (order: EntryOrder) => change({ order }),
    page,
    // Does nothing for a page the list does not have
    setPage: (page: number) => change({ page }),
    totalPages,
  };
};
