import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ContentType } from '@/configurations/registry';
import { fetchEntrySummaries } from '@/lib/api';

type QueryOptions<T extends ContentType = ContentType> = {
  contentType: T;
  enabled?: boolean;
};

const getQueryOptions = <T extends ContentType>({
  contentType,
  enabled,
}: QueryOptions<T>) => ({
  queryKey: [contentType],
  queryFn: () => fetchEntrySummaries(contentType),
  staleTime: 'static' as const,
  networkMode: 'always' as const, // Fail when offline instead of waiting for the network
  enabled,
});

export const useEntrySummariesQuery = <T extends ContentType>(
  options: QueryOptions<T>,
) => {
  return useQuery(getQueryOptions(options));
};

// Fetches on demand, or returns what an earlier query already fetched
export const useFetchEntrySummaries = <T extends ContentType>(
  contentType: T,
) => {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery(getQueryOptions({ contentType }));
};
