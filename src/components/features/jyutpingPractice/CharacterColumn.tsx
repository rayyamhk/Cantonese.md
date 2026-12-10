import type { ReactNode } from 'react';
import { ResultMark } from '@/components/features/jyutpingPractice/ResultMark';
import type { Mark } from '@/lib/games/jyutpingGame';
import { cn } from '@/shared/lib/utils';

type CharacterColumnProps = {
  character: string;
  isCurrent: boolean;
  mark: Mark | undefined; // Once answered
  field: ReactNode; // While asking
};

// A character of the phrase, with its field under it while asking, and its
// marked syllable once answered
export const CharacterColumn = ({
  character,
  isCurrent,
  mark,
  field,
}: CharacterColumnProps) => {
  // Tapping a character goes to its field
  const Column = field ? 'label' : 'span';
  return (
    // The row under the character keeps its height once answered, so the
    // phrase does not move
    <Column
      data-current={isCurrent || undefined}
      className="group/character grid grid-rows-[auto_minmax(--spacing(8),auto)] justify-items-center gap-2"
    >
      <CharacterBox mark={mark}>{character}</CharacterBox>
      {field ||
        (mark && (
          <span
            aria-hidden
            data-syllable
            className="text-muted-foreground text-sm font-normal"
          >
            <MarkedSyllable mark={mark} />
          </span>
        ))}
    </Column>
  );
};

// A character in a square with dashed guides, as on 田字格 writing paper. It
// stands out while its syllable is typed, and takes the colour of its mark.
const CharacterBox = ({
  mark,
  children,
}: {
  mark: Mark | undefined;
  children: ReactNode;
}) => (
  <span
    className={cn(
      // Its own layer, so that the guides go under the character but over the fill
      'relative isolate grid size-12 place-items-center rounded-xl border-2 transition-colors md:size-16',
      'before:border-foreground/15 after:border-foreground/15 before:absolute before:inset-x-1 before:top-1/2 before:-z-10 before:border-t before:border-dashed after:absolute after:inset-y-1 after:left-1/2 after:-z-10 after:border-l after:border-dashed',
      mark?.isRight
        ? 'border-green-600/50 bg-green-500/10 dark:border-green-400/50'
        : mark
          ? 'border-destructive/50 bg-destructive/10'
          : 'border-foreground/15 bg-card group-data-current/character:border-foreground/60 shadow-xs group-data-current/character:shadow-md',
    )}
  >
    {children}
  </span>
);

// What the reader typed, marked with a colour, a tick or a cross and a pop or
// a shake, and the right syllable under a wrong one
const MarkedSyllable = ({ mark }: { mark: Mark }) => (
  <span className="flex flex-col items-center">
    <span
      data-result={mark.isRight ? 'right' : 'wrong'}
      className={cn(
        'inline-flex items-center gap-0.5',
        mark.isRight
          ? 'motion-safe:animate-pop text-green-700 dark:text-green-400'
          : 'text-destructive motion-safe:animate-shake',
      )}
    >
      {/* Struck through apart from the mark */}
      <span className={cn(!mark.isRight && 'line-through')}>{mark.typed}</span>
      <ResultMark isRight={mark.isRight} className="size-3.5" stroke={3} />
    </span>
    {!mark.isRight && (
      <span data-expected className="text-green-700 dark:text-green-400">
        {mark.expected}
      </span>
    )}
  </span>
);
