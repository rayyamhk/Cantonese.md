import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { cn } from '@/shared/lib/utils';

type PhraseRowProps = {
  labelledBy: string;
  text: string;
  centredIndex: number;
  version: string;
  // Reached by keyboard only once answered, to scroll through the marks. While
  // asking, the keyboard goes through the fields in it.
  isReviewed: boolean;
  children: ReactNode;
};

// The phrase in one row, however long. A phrase too long for the row scrolls,
// and the reader can swipe it. It is named after the phrase alone, so the
// syllables are not read out with it.
export const PhraseRow = ({
  labelledBy,
  text,
  centredIndex,
  version,
  isReviewed,
  children,
}: PhraseRowProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const fades = useCentredRow(ref, centredIndex, text, version);

  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={labelledBy}
      // A row with fields in it takes no focus of its own
      tabIndex={isReviewed ? 0 : undefined}
      data-fade-start={fades.start || undefined}
      data-fade-end={fades.end || undefined}
      className={cn(
        'relative flex w-full gap-x-1 overflow-x-auto overscroll-x-contain py-1 text-3xl leading-tight font-bold md:gap-x-1.5 md:text-4xl',
        // Slides, unless the reader has reduce motion on
        'motion-safe:scroll-smooth',
        // Swiped, with no scrollbar, and a ring inside, since the edges fade
        'focus-visible:inset-ring-ring/50 scrollbar-none rounded-xl outline-none focus-visible:inset-ring-3 [&::-webkit-scrollbar]:hidden',
        // In the middle while it fits, and from its start once it does not
        'justify-center-safe',
        // An edge fades while there are characters beyond it
        '[--fade-end:black] [--fade-start:black] data-fade-end:[--fade-end:transparent] data-fade-start:[--fade-start:transparent]',
        'mask-[linear-gradient(to_right,var(--fade-start),black_--spacing(10),black_calc(100%-(--spacing(10))),var(--fade-end))]',
      )}
    >
      {children}
    </div>
  );
};

// Scrolls a row too long for itself to bring one of its items to the middle,
// as near as the row's ends allow, and says which of its edges have items
// beyond them. A new phrase starts in place; after that the row follows its
// own scroll behaviour.
const useCentredRow = (
  ref: RefObject<HTMLElement | null>,
  index: number,
  phrase: string,
  version: string,
) => {
  const placedPhrase = useRef<string | null>(null);
  const [fades, setFades] = useState({ start: false, end: false });

  useLayoutEffect(() => {
    const row = ref.current!;
    const item = row.children[index] as HTMLElement;
    const centre = (behavior?: ScrollBehavior) =>
      row.scrollTo({
        left: item.offsetLeft + item.offsetWidth / 2 - row.clientWidth / 2,
        behavior,
      });
    if (placedPhrase.current !== phrase) {
      placedPhrase.current = phrase;
      centre('instant');
      return;
    }
    centre();
    // And again once the browser has brought the field typed in into view,
    // which cuts the slide short
    const frame = requestAnimationFrame(() => centre());
    return () => cancelAnimationFrame(frame);
  }, [ref, index, phrase, version]);

  useEffect(() => {
    const row = ref.current!;
    const update = () => {
      const { left, right } = row.getBoundingClientRect();
      const start =
        row.firstElementChild!.getBoundingClientRect().left < left - 1;
      const end =
        row.lastElementChild!.getBoundingClientRect().right > right + 1;
      setFades((fades) =>
        fades.start === start && fades.end === end ? fades : { start, end },
      );
    };
    const frame = requestAnimationFrame(update);
    row.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      row.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ref, version]);

  return fades;
};
