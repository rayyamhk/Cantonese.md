import { Fragment } from 'react';
import {
  type Part,
  splitSyllable,
} from '@/features/jyutping/lib/jyutpingLadder';
import { cn } from '@/lib/utils';

const parts: Part[] = ['initial', 'final', 'tone'];

// One colour for each part, wherever the instructions name or mark it
export const partClassNames: Record<Part, string> = {
  initial: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  final: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  tone: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
};

// The parts in which two syllables differ
export const findDifferentParts = (a: string, b: string): Part[] => {
  const [partsOfA, partsOfB] = [splitSyllable(a), splitSyllable(b)];
  return parts.filter((part) => partsOfA[part] !== partsOfB[part]);
};

type SyllablePartsProps = {
  syllable: string;
  marked: Part[]; // No initial, as in 鴉 aa1, has nothing to mark
  className?: string;
};

// A syllable with some of its parts marked, each in its own colour
export const SyllableParts = ({
  syllable,
  marked,
  className,
}: SyllablePartsProps) => {
  const sounds = splitSyllable(syllable);
  return (
    <span className={cn('font-medium', className)}>
      {parts.map((part) =>
        sounds[part] && marked.includes(part) ? (
          <mark
            key={part}
            className={cn('rounded-sm px-px', partClassNames[part])}
          >
            {sounds[part]}
          </mark>
        ) : (
          <Fragment key={part}>{sounds[part]}</Fragment>
        ),
      )}
    </span>
  );
};
