import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { loadJyutpingConverter } from '@/lib/jyutping';

export type JyutpingState = ReturnType<typeof useJyutping>;

// Off on every entry: turning it on for one entry leaves it off on the next.
// An entry is known by its path, since a file name is unique only in its type.
export const useJyutping = (entryPath: string) => {
  const [pressedPath, setPressedPath] = useState<string | null>(null);
  const isPressed = pressedPath === entryPath;

  const { data, isPending } = useQuery({
    queryKey: ['jyutpingConverter'],
    queryFn: loadJyutpingConverter,
    enabled: isPressed,
    staleTime: 'static',
    networkMode: 'always', // Fail when offline instead of waiting for the network
  });

  return {
    isPressed,
    isLoading: isPressed && isPending,
    converter: isPressed ? data : undefined,
    setPressed: (pressed: boolean) =>
      setPressedPath(pressed ? entryPath : null),
  };
};
