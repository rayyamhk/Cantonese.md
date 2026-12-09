// The order and the page of a list, kept in its address as `sort` and `page`,
// so that a link or a reload shows the same entries. The address leaves out
// whatever is the default, and anything it says that the list cannot show
// gets the default instead.

import { entryOrders, type EntryOrder } from '@/lib/entrySelection';

export type ListAddress = { order: EntryOrder; page: number };

// The query of an address, as the router reads it and takes it back
type Query = Record<string, string | string[] | number | undefined>;

type ListChange = { order: EntryOrder } | { page: number };

// What the page's HTML holds, and what an address that says nothing shows
export const defaultListAddress: ListAddress = { order: 'newest', page: 1 };

const isPageOf = (page: number, totalPages: number) =>
  Number.isInteger(page) && page >= 1 && page <= totalPages;

export const readListAddress = (
  query: Query,
  totalPages: number,
): ListAddress => {
  const order = entryOrders.find((order) => order === query['sort']);
  const page = Number(query['page']);

  return {
    order: order ?? defaultListAddress.order,
    page: isPageOf(page, totalPages) ? page : defaultListAddress.page,
  };
};

// The query once the list changes. A new order goes back to the first page,
// and a new page keeps the order. Null for a page the list does not have or
// is already on, since the address stays as it is.
export const changeListAddress = (
  query: Query,
  totalPages: number,
  change: ListChange,
): Query | null => {
  const current = readListAddress(query, totalPages);
  if (
    'page' in change &&
    (!isPageOf(change.page, totalPages) || change.page === current.page)
  ) {
    return null;
  }

  const { order, page } =
    'order' in change
      ? { order: change.order, page: defaultListAddress.page }
      : { order: current.order, page: change.page };
  const rest = { ...query };
  delete rest['sort'];
  delete rest['page'];

  return {
    ...rest,
    ...(order !== defaultListAddress.order && { sort: order }),
    ...(page !== defaultListAddress.page && { page }),
  };
};
