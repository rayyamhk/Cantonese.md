import { useEffect, useEffectEvent, useState } from 'react';

// Moves the focus where a move asks for it, once the page shows what the move
// changed: the place may only appear, or be ready, as the page renders. Each
// request is new, so asking twice for the same place still moves the focus
// there, as after the reader has left it.
export const useFocusRequest = <Target>(
  // Where the focus goes as soon as the page shows, if anywhere
  initial: Target | null,
  // Moves the focus to a place, as the page shows it at the time
  focus: (target: Target) => void,
) => {
  const [request, setRequest] = useState<{ target: Target } | null>(
    initial === null ? null : { target: initial },
  );
  const focusTarget = useEffectEvent(focus);
  useEffect(() => {
    if (request) {
      focusTarget(request.target);
    }
  }, [request]);

  return (target: Target) => setRequest({ target });
};
