import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { loadJyutpingConverter } from '@/features/idioms/lib/jyutpingReadings';

export type JyutpingReadingsState = ReturnType<typeof useJyutpingReadings>;

// Off on every entry: turning it on for one entry leaves it off on the next.
// An entry is known by its path, since a file name is unique only in its type.
export const useJyutpingReadings = (entryPath: string) => {
  const [pressedPath, setPressedPath] = useState<string | null>(null);
  const isOn = pressedPath === entryPath;

  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ['jyutpingConverter'],
    queryFn: loadJyutpingConverter,
    enabled: isOn,
    staleTime: 'static',
    networkMode: 'always', // Fail when offline instead of waiting for the network
    retry: false, // Tell the reader at once; pressing again tries again
  });

  // A failed download turns it off again until the reader tries again
  const hasFailed = isOn && isError && !isFetching;

  return {
    isPressed: isOn && !hasFailed,
    isLoading: isOn && !data && !hasFailed, // Also while trying again
    hasFailed,
    converter: isOn ? data : undefined,
    setPressed: (pressed: boolean) => {
      setPressedPath(pressed ? entryPath : null);

      if (pressed && isError) {
        void refetch();
      }
    },
  };
};
