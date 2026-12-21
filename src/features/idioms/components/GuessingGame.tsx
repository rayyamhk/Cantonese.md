import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { IconArrowRight, IconCheck, IconX } from '@tabler/icons-react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import { StreakBadge } from '@/features/games/components/FeatBadge';
import { ProgressRow } from '@/features/games/components/ProgressRow';
import { RoundEnd } from '@/features/games/components/RoundEnd';
import { RoundSwitch } from '@/features/games/components/RoundSwitch';
import { Status } from '@/features/games/components/Status';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import { useRounds, type ReadyRounds } from '@/features/games/hooks/useRounds';
import { getMistakeNote } from '@/features/games/lib/mistakeMessages';
import { useIdiomSummaries } from '@/features/idioms/hooks/useIdiomSummaries';
import { useIsNearScreen } from '@/features/idioms/hooks/useIsNearScreen';
import {
  getScoreMessage,
  playGuessing,
  resultOf,
  startRound,
  type GuessingAction,
  type GuessingFocusTarget,
  type Question as GuessingQuestion,
  type Result,
  type Round as GuessingRound,
} from '@/features/idioms/lib/guessingGame';
import { addresses } from '@/lib/addresses';
import { cn } from '@/lib/utils';
import { Paper } from './Paper';

// A round of questions about the idioms. The entries arrive in the browser, once
// the game is near the screen, so the page's HTML only holds a placeholder and
// every visit gets its own round. The placeholder is as large as the game, so that
// nothing below moves.
export const GuessingGame = ({
  exceptFileName,
  footer,
}: {
  // The idiom of the page it is on, which gives the answer away
  exceptFileName?: string;
  footer?: ReactNode; // Under the board
}) => {
  const { ref, isNear } = useIsNearScreen();
  const { state, retry } = useIdiomSummaries({ enabled: isNear });
  const rounds = useRounds({
    // It asks about the idioms themselves
    items:
      state.status === 'ready'
        ? state.summaries.filter(({ fileName }) => fileName !== exceptFileName)
        : undefined,
    failure:
      state.status === 'failed'
        ? { isRetrying: state.isRetrying, retry: () => void retry() }
        : null,
    startRound,
    // Best scores saved by earlier versions of the site are under this key too
    bestScoreKey: 'guess-best-score',
    mistakeBank: {
      key: 'guess-mistakes',
      idOf: ({ fileName }) => fileName,
      itemOf: ({ entry }) => entry,
    },
  });

  return (
    <Section
      ref={ref}
      id="guess"
      title="估一估"
      subtitle="睇住謎面，揀啱個謎底"
      // The header covers the top
      className="scroll-mt-16 space-y-4"
    >
      <RoundSwitch rounds={rounds} />
      {rounds.status === 'ready' ? (
        <Round key={rounds.roundKey} rounds={rounds} />
      ) : rounds.status === 'failed' ? (
        <Board
          paper={
            <Paper className={paperClassNames}>
              <LoadFailure
                retry={rounds.retry}
                isRetrying={rounds.isRetrying}
              />
            </Paper>
          }
        />
      ) : (
        <Board
          paper={<Skeleton className="h-full rounded-4xl" />}
          panel={
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {[1, 2, 3, 4].map((key) => (
                <Skeleton key={key} className="h-11 rounded-4xl sm:h-12" />
              ))}
            </div>
          }
        />
      )}
      {footer}
    </Section>
  );
};

// The paper beside the options on a wide screen, and above them on a phone. It is
// the same size whatever it shows, so that what is below never moves. On a phone
// it is little taller than the longest explanation, so that the options show too.
const Board = ({
  paper,
  panel,
  onKeyDown,
}: {
  paper: ReactNode;
  panel?: ReactNode;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
}) => (
  <div
    onKeyDown={onKeyDown}
    className="mx-auto grid h-[29.5rem] max-w-4xl grid-rows-[15.5rem_1fr] gap-4 md:h-80 md:grid-cols-2 md:grid-rows-1 md:gap-8"
  >
    {paper}
    <div className="flex min-h-0 flex-col justify-center gap-3 md:gap-4">
      {panel}
    </div>
  </div>
);

// The paper takes the focus when it changes, so it needs a ring for the keyboard
const paperClassNames =
  'h-full items-center justify-center gap-2 px-6 py-4 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/30 md:gap-3 md:px-10 md:py-6';

const Round = ({ rounds }: { rounds: ReadyRounds<GuessingRound> }) => {
  const {
    round,
    playMove,
    isNewBest,
    bestScore,
    restart,
    isFocusedOnStart,
    kind,
    switchTo,
    mistakeCount,
    rightAnswersNeeded,
  } = rounds;
  const isOfMistakes = kind === 'mistakes';
  // The paper shows what changed: the answer, the next question or the score.
  // A move asks for the focus to follow it, once the paper shows it.
  const paperRef = useRef<HTMLDivElement>(null);
  const requestFocus = useFocusRequest<GuessingFocusTarget>(
    isFocusedOnStart ? 'paper' : null,
    () => paperRef.current?.focus(),
  );
  // What the last move gave a screen reader to say
  const [announcement, setAnnouncement] = useState('');

  // Plays what the reader did, and does what the move says
  const send = (action: GuessingAction) => {
    const move = playMove((latest) => playGuessing(latest, action));
    if (move?.announcement !== undefined) {
      setAnnouncement(move.announcement);
    }
    if (move?.focus) {
      requestFocus(move.focus);
    }
  };
  const pick = (option: string) => send({ type: 'choose', option });
  const next = () => send({ type: 'moveOn' });

  if (round.phase === 'finished') {
    return (
      <RoundEnd
        verb="答啱"
        round={round}
        message={getScoreMessage(round.score, round.total)}
        bestScore={bestScore}
        isNewBest={isNewBest}
        restart={restart}
        mistakes={
          isOfMistakes
            ? { count: mistakeCount, playAll: () => switchTo('all') }
            : null
        }
      >
        {({ score, summary }) => (
          <Board
            paper={
              <Paper ref={paperRef} tabIndex={-1} className={paperClassNames}>
                {score}
              </Paper>
            }
            panel={summary}
          />
        )}
      </RoundEnd>
    );
  }

  const {
    question: { entry, options },
    progress: { number, total, isLast, answeredCount, score, streak },
  } = round;
  const isAnswered = round.phase === 'answered';
  const isRight = isAnswered && round.isRight;
  // How far the idiom is from leaving the bank
  const note =
    isOfMistakes && isAnswered
      ? getMistakeNote(isRight, rightAnswersNeeded)
      : '';

  // Keys 1 to 4 pick an option, and Enter moves on unless it presses a button or a link
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const option = /^[1-4]$/.test(event.key)
      ? options[Number(event.key) - 1]
      : undefined;
    if (option && !isAnswered) {
      event.preventDefault();
      pick(option);
    } else if (
      event.key === 'Enter' &&
      isAnswered &&
      !(event.target as HTMLElement).closest('a, button')
    ) {
      event.preventDefault();
      next();
    }
  };

  return (
    <>
      {/* The note is of the bank as it is now, with this answer in it */}
      <Status>
        {announcement + (note && `${isRight ? '' : '。'}${note}`)}
      </Status>
      <Board
        onKeyDown={handleKeyDown}
        paper={
          <Paper ref={paperRef} tabIndex={-1} className={paperClassNames}>
            <Question entry={entry} streak={streak} isAnswered={isAnswered} />
          </Paper>
        }
        panel={
          <>
            <ProgressRow
              number={number}
              total={total}
              answeredCount={answeredCount}
              score={score}
              scoreLabel="答啱"
            />
            <Options round={round} onPick={pick} />
            <Verdict
              isAnswered={isAnswered}
              isRight={isRight}
              note={note}
              isLast={isLast}
              onNext={next}
            />
          </>
        }
      />
    </>
  );
};

// The idiom asked about, and its answer once it is given
const Question = ({
  entry,
  streak,
  isAnswered,
}: {
  entry: GuessingQuestion['entry'];
  streak: number;
  isAnswered: boolean;
}) => (
  <>
    <StreakBadge streak={streak} className="absolute top-2 right-3 md:top-3" />
    <Typography variant="h3" className="font-bold">
      {entry.term}
    </Typography>
    <Typography
      as="p"
      className={cn(
        'text-xl font-semibold md:text-2xl',
        !isAnswered && 'text-muted-foreground',
      )}
    >
      ── {isAnswered ? entry.answer : '？'}
    </Typography>
    {isAnswered && (
      <div className="motion-safe:animate-in motion-safe:fade-in flex flex-col items-center gap-2 motion-safe:duration-300 md:gap-3">
        <Typography className="text-muted-foreground text-sm md:text-sm">
          {entry.explanation}
        </Typography>
        {/* In a new tab, as leaving the page would lose the round */}
        <ButtonLink
          href={addresses.idiom(entry.fileName).path}
          isNewTab
          variant="link"
          size="sm"
        >
          了解多啲
        </ButtonLink>
      </div>
    )}
  </>
);

// The answers to choose from, each showing how it turned out
const Options = ({
  round,
  onPick,
}: {
  round: Exclude<GuessingRound, { phase: 'finished' }>;
  onPick: (option: string) => void;
}) => {
  const isAnswered = round.phase === 'answered';
  const isRight = isAnswered && round.isRight;

  return (
    <div
      role="group"
      aria-label="答案選項"
      className="grid grid-cols-2 gap-2 sm:gap-3"
    >
      {round.question.options.map((option, optionIndex) => {
        const result = resultOf(round, option);
        const key = `${optionIndex + 1}`;
        return (
          <Button
            key={option}
            variant="outline"
            aria-keyshortcuts={key}
            data-result={result}
            disabled={isAnswered}
            onClick={() => onPick(option)}
            className={cn(
              'relative h-auto min-h-11 px-3 py-2 text-sm whitespace-normal sm:min-h-12 sm:px-4 sm:text-base pointer-fine:px-9',
              isAnswered && 'disabled:opacity-40',
              result === 'right' &&
                'border-green-600 bg-green-600/10 text-green-700 disabled:opacity-100 dark:text-green-400',
              // Only the chosen option moves: a pop when right, a shake when wrong
              result === 'right' && isRight && 'motion-safe:animate-pop',
              result === 'wrong' &&
                'border-destructive bg-destructive/10 text-destructive motion-safe:animate-shake disabled:opacity-100',
            )}
          >
            {/* Only where there is likely a keyboard */}
            <span
              aria-hidden
              className="border-border text-muted-foreground absolute top-1/2 left-3 hidden size-5 -translate-y-1/2 place-items-center rounded-full border text-xs pointer-fine:grid"
            >
              {key}
            </span>
            {option}
            {result && <Mark result={result} />}
          </Button>
        );
      })}
    </div>
  );
};

// Whether the choice was right, with the note that follows if there is any, and
// the button that moves on. It is kept in place before the answer, so that
// nothing moves once it is given.
const Verdict = ({
  isAnswered,
  isRight,
  note,
  isLast,
  onNext,
}: {
  isAnswered: boolean;
  isRight: boolean;
  note: string;
  isLast: boolean;
  onNext: () => void;
}) => (
  <div
    className={cn(
      'flex items-center justify-between gap-4',
      !isAnswered && 'invisible',
    )}
  >
    {/* The status of the round already reads it out */}
    <Typography
      as="span"
      aria-hidden
      className={cn(
        // Where it is too long for a narrow phone, it breaks only before the note
        'flex items-center gap-1.5 font-semibold break-keep',
        isRight ? 'text-green-700 dark:text-green-400' : 'text-destructive',
      )}
    >
      {isAnswered && (isRight ? <IconCheck /> : <IconX />)}
      {isAnswered && `${isRight ? '答啱！' : '答錯！'}${note}`}
    </Typography>
    <Button onClick={onNext} disabled={!isAnswered}>
      {isLast ? '睇結果' : '下一題'}
      <IconArrowRight />
    </Button>
  </div>
);

// A tick or a cross on the corner of an option, so that colour is not the only sign
const Mark = ({ result }: { result: Result }) => (
  <span
    aria-hidden
    data-mark={result}
    className={cn(
      'absolute -top-2 -right-2 grid size-6 place-items-center rounded-full text-white shadow-sm',
      result === 'right' ? 'bg-green-600' : 'bg-destructive',
    )}
  >
    {result === 'right' ? (
      <IconCheck className="size-4" stroke={3} />
    ) : (
      <IconX className="size-4" stroke={3} />
    )}
  </span>
);
