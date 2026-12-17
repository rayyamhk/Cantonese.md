import type { RefObject } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import { cn } from '@/lib/utils';
import { ResultMark } from './ResultMark';

type AnswerFooterProps = {
  problemId: string;
  problem: string | null; // What keeps the answer from being graded
  // Once answered. The note follows the result, if there is any.
  answer: { isRight: boolean; note: string; reportUrl: string } | null;
  isLast: boolean;
  onMoveOn: () => void;
  moveOnRef: RefObject<HTMLButtonElement | null>;
};

// Under the answer: what keeps it from being graded, then once it is, the
// result and the button that moves on. Kept in place before the answer, so
// that nothing moves once it is given.
export const AnswerFooter = ({
  problemId,
  problem,
  answer,
  isLast,
  onMoveOn,
  moveOnRef,
}: AnswerFooterProps) => (
  <div className="grid w-full max-w-sm *:col-start-1 *:row-start-1">
    <Typography
      variant="muted"
      id={problemId}
      aria-live="polite"
      className="text-destructive self-center text-center text-sm"
    >
      {problem}
    </Typography>
    <div
      className={cn(
        'flex items-center justify-between gap-4',
        !answer && 'invisible',
      )}
    >
      <div className="flex flex-col gap-1">
        {/* The status above already reads it out. Where it is too long for the
            narrowest phones, it breaks only before the note. */}
        <Typography
          as="span"
          aria-hidden
          className={cn(
            'flex items-center gap-1.5 font-semibold break-keep',
            answer?.isRight
              ? 'text-green-700 dark:text-green-400'
              : 'text-destructive',
          )}
        >
          {answer && <ResultMark isRight={answer.isRight} />}
          {answer && `${answer.isRight ? '答啱！' : '答錯！'}${answer.note}`}
        </Typography>
        {answer && (
          <Link
            href={answer.reportUrl}
            className="text-muted-foreground text-xs"
          >
            讀音有錯？話我哋知
          </Link>
        )}
      </div>
      {/* Shows at once with the answer, so that it can take the focus: a button
          fades every property by default, even the visibility of the row */}
      <Button
        ref={moveOnRef}
        onClick={onMoveOn}
        disabled={!answer}
        className="transition-colors"
      >
        {isLast ? '睇結果' : '下一題'}
        <IconArrowRight />
      </Button>
    </div>
  </div>
);
