import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type RungRowProps = {
  character: string;
  syllable: string;
  detail?: ReactNode; // Such as what the step changed
  className?: string;
};

// A character of the ladder with its syllable, which is always shown: reading
// it is what the game is about
export const RungRow = ({
  character,
  syllable,
  detail,
  className,
}: RungRowProps) => (
  <li
    className={cn(
      'bg-muted/50 grid grid-cols-[2.5rem_1fr] items-center gap-3 rounded-2xl px-4 py-2 text-left',
      className,
    )}
  >
    <span className="text-3xl leading-none">{character}</span>
    <span className="flex min-w-0 flex-col">
      <span className="text-base font-medium">{syllable}</span>
      {detail && (
        <span className="text-muted-foreground text-xs">{detail}</span>
      )}
    </span>
  </li>
);
