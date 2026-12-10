import { queryOptions } from '@tanstack/react-query';
import { loadJyutpingConverter } from './jyutpingConverter';

// One query for every page, so that the article readings and the converter
// share a single download. A module of its own, so that a test can fake the
// download.
export const jyutpingConverterQuery = queryOptions({
  queryKey: ['jyutpingConverter'],
  queryFn: loadJyutpingConverter,
  staleTime: 'static',
  networkMode: 'always', // Fail when offline instead of waiting for the network
  retry: false, // Tell the reader at once; they choose when to try again
});
