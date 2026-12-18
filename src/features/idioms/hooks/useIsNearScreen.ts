import { useCallback, useState } from 'react';

// Far enough that what loads has usually arrived before the reader does
const MARGIN = '400px 0px';

// Whether an element has come near the screen, for what need not load until
// then. Once it has, it stays so.
export const useIsNearScreen = () => {
  const [isNear, setIsNear] = useState(false);

  const ref = useCallback((element: Element | null) => {
    if (!element) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(({ isIntersecting }) => isIntersecting)) {
          setIsNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: MARGIN },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, isNear };
};
