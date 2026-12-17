import type { ReactNode } from 'react';
import { IconArrowBackUp } from '@tabler/icons-react';
import { ListenButton } from '@/components/ListenButton';
import { cn } from '@/lib/utils';

type RungRowProps = {
  character: string;
  syllable: string;
  detail?: ReactNode; // Such as what the step changed
  onGoBack?: () => void; // Makes the row a button that goes back to it
  children?: ReactNode; // Under the row, such as the paths tried from it
  className?: string;
};

// A character of the ladder with its syllable, which is always shown: reading
// it is what the game is about
export const RungRow = ({
  character,
  syllable,
  detail,
  onGoBack,
  children,
  className,
}: RungRowProps) => {
  const content = (
    <>
      <span className="text-3xl leading-none">{character}</span>
      <span className="flex min-w-0 flex-col">
        <span className="text-base font-medium">{syllable}</span>
        {detail && (
          <span className="text-muted-foreground text-xs">{detail}</span>
        )}
      </span>
    </>
  );
  const mainClassName =
    'grid min-w-0 flex-1 grid-cols-[2.5rem_1fr_auto] items-center gap-3 rounded-2xl py-2 ps-4 pe-2 text-left';
  return (
    <li className={cn('bg-muted/50 rounded-2xl', className)}>
      <div className="flex items-center pe-2">
        {onGoBack ? (
          <button
            type="button"
            onClick={onGoBack}
            aria-label={`返去${character} ${syllable}`}
            title="返去呢步"
            className={cn(
              mainClassName,
              'group/rung hover:bg-muted focus-visible:ring-ring/30 cursor-pointer transition-colors outline-none focus-visible:ring-3',
            )}
          >
            {content}
            <IconArrowBackUp
              aria-hidden
              className="text-muted-foreground group-hover/rung:text-foreground size-4 transition-colors"
            />
          </button>
        ) : (
          <div className={mainClassName}>{content}</div>
        )}
        <ListenButton
          syllables={[syllable]}
          variant="ghost"
          size="icon-sm"
          aria-label={`聽「${character}」${syllable} 讀音`}
          className="text-muted-foreground hover:text-foreground shrink-0"
        />
      </div>
      {children}
    </li>
  );
};
