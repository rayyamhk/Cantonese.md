import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { IconArrowRight, IconCheck, IconX } from '@tabler/icons-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import { Section } from '@/components/Section';
import { LoadError } from '@/components/content/LoadError';
import { Paper } from '@/components/content/idioms/Paper';
import { useEntrySummaries } from '@/hooks/useEntrySummaries';
import { addresses } from '@/lib/addresses';
import {
  readBestScore,
  saveBestScore,
  subscribeToBestScore,
} from '@/lib/bestScore';
import {
  createRound,
  getScoreMessage,
  isCelebrated,
  ROUND_LENGTH,
} from '@/lib/guessingGame';
import { cn } from '@/lib/utils';
import type { EntrySummary } from '@/configurations/types';

type Idiom = EntrySummary<'idioms'>;

// A round of questions on the idioms list page. The entries arrive in the browser,
// so the page's HTML only holds a placeholder and every visit gets its own round.
export const GuessingGame = () => {
  const { state, retry } = useEntrySummaries('idioms');
  const [roundNumber, setRoundNumber] = useState(0);
  // The button that had the focus is gone once the entries arrive
  const [hasRetried, setHasRetried] = useState(false);
  // The server has no storage, so the page's HTML has no best score
  const bestScore = useSyncExternalStore(
    subscribeToBestScore,
    readBestScore,
    () => null,
  );

  return (
    <Section
      id="guess"
      title={
        <div className="relative">
          <Typography variant="h2">估一估</Typography>
          {bestScore !== null && (
            // Beside the title, which stays in the middle
            <Badge
              variant="secondary"
              className="absolute top-1/2 left-full ms-2 -translate-y-1/2 md:ms-3"
            >
              {formatBestScore(bestScore)}
            </Badge>
          )}
        </div>
      }
      subtitle="歇後語上半句係謎面，揀出啱嘅下半句！"
      // The hero above already leaves room, and the header covers the top
      className="scroll-mt-16 pt-0 md:pt-0 lg:pt-0"
    >
      {state.status === 'ready' ? (
        // A new key starts a new round, with nothing kept from the last one
        <Round
          key={roundNumber}
          entries={state.summaries}
          bestScore={bestScore}
          onRestart={() => setRoundNumber((number) => number + 1)}
          // Only a round the reader asked for takes the focus, not the first one
          isFocusedOnStart={roundNumber > 0 || hasRetried}
        />
      ) : state.status === 'failed' ? (
        <Board
          paper={
            <Paper className={paperClassNames}>
              <LoadError />
              <Button
                variant="outline"
                onClick={() => {
                  setHasRetried(true);
                  void retry();
                }}
                disabled={state.isRetrying}
                focusableWhenDisabled
              >
                再試
              </Button>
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
    </Section>
  );
};

// The paper beside the options on a wide screen, and above them on a phone. It is
// the same size whatever it shows, so that the cards below never move.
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
    className="mx-auto grid h-[33rem] max-w-4xl grid-rows-[19rem_1fr] gap-4 md:h-80 md:grid-cols-2 md:grid-rows-1 md:gap-8"
  >
    {paper}
    <div className="flex min-h-0 flex-col justify-center gap-3 md:gap-4">
      {panel}
    </div>
  </div>
);

// The paper takes the focus when it changes, so it needs a ring for the keyboard
const paperClassNames =
  'h-full items-center justify-center gap-3 px-6 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/30 md:px-10';

type Result = 'right' | 'wrong';

// The badge for a feat, such as a streak
const highlightClassNames =
  'bg-amber-500/15 font-semibold text-amber-700 dark:text-amber-300';

const formatBestScore = (score: number) => `最高分：${score}/${ROUND_LENGTH}`;

type RoundProps = {
  entries: Idiom[];
  bestScore: number | null;
  onRestart: () => void;
  isFocusedOnStart: boolean;
};

const Round = ({
  entries,
  bestScore,
  onRestart,
  isFocusedOnStart,
}: RoundProps) => {
  // Picked once, when the round starts
  const [questions] = useState(() => createRound(entries));
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string>();
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0); // Right answers in a row
  const [isNewBest, setIsNewBest] = useState(false);

  // The paper shows what changed: the answer, the next question or the score.
  // Each change asks for the focus to follow it, once the paper shows it.
  const paperRef = useRef<HTMLDivElement>(null);
  const [focusRequest, setFocusRequest] = useState(isFocusedOnStart ? 1 : 0);
  useEffect(() => {
    if (focusRequest > 0) {
      paperRef.current?.focus();
    }
  }, [focusRequest]);
  const moveFocus = () => setFocusRequest((request) => request + 1);

  const question = questions[index];
  const total = questions.length;

  if (!question) {
    const message = getScoreMessage(score, total);
    return (
      <>
        <Status>
          {`你估中咗 ${score}/${total} 題。${message}${isNewBest ? '新紀錄！' : ''}`}
        </Status>
        <Board
          paper={
            <Paper ref={paperRef} tabIndex={-1} className={paperClassNames}>
              {isCelebrated(score, total) && <Confetti />}
              {/* Positioned, so that the score shows above the confetti */}
              <Typography className="text-muted-foreground relative">
                你估中咗
              </Typography>
              <Typography
                as="p"
                className="relative text-5xl font-bold md:text-6xl"
              >
                {score}/{total}
              </Typography>
              <Typography className="text-muted-foreground relative">
                題
              </Typography>
            </Paper>
          }
          panel={
            <div className="flex flex-col items-center gap-6 text-center">
              <Typography variant="h4" as="p">
                {message}
              </Typography>
              {bestScore !== null && (
                <div className="flex items-center gap-2 text-sm">
                  {isNewBest && (
                    <Badge className={highlightClassNames}>新紀錄！</Badge>
                  )}
                  <span className="text-muted-foreground">
                    {formatBestScore(bestScore)}
                  </span>
                </div>
              )}
              <Button size="xl" onClick={onRestart}>
                再玩一次
              </Button>
            </div>
          }
        />
      </>
    );
  }

  const { entry, options } = question;
  const isAnswered = choice !== undefined;
  const isRight = choice === entry.answer;
  const isLast = index === total - 1;
  const answeredCount = index + (isAnswered ? 1 : 0);

  const choose = (option: string) => {
    setChoice(option);
    if (option === entry.answer) {
      setScore((score) => score + 1);
      setStreak((streak) => streak + 1);
    } else {
      setStreak(0);
    }
    moveFocus();
  };

  const next = () => {
    if (isLast) {
      setIsNewBest(saveBestScore(score));
    }
    setChoice(undefined);
    setIndex((index) => index + 1);
    moveFocus();
  };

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
      choose(option);
    } else if (
      event.key === 'Enter' &&
      isAnswered &&
      !(event.target as HTMLElement).closest('a, button')
    ) {
      event.preventDefault();
      next();
    }
  };

  const getResult = (option: string): Result | undefined => {
    if (!isAnswered) {
      return undefined;
    }
    if (option === entry.answer) {
      return 'right';
    }
    return option === choice ? 'wrong' : undefined;
  };

  return (
    <>
      <Status>
        {isAnswered &&
          (isRight ? '估中咗！' : `估錯咗！答案係「${entry.answer}」`)}
      </Status>
      <Board
        onKeyDown={handleKeyDown}
        paper={
          <Paper ref={paperRef} tabIndex={-1} className={paperClassNames}>
            {streak >= 2 && (
              // A new key for each count, so that it pops again
              <Badge
                key={streak}
                className={cn(
                  'motion-safe:animate-pop absolute top-3 right-3',
                  highlightClassNames,
                )}
              >
                {`連中 ${streak} 題 🔥`}
              </Badge>
            )}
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
              <div className="motion-safe:animate-in motion-safe:fade-in flex flex-col items-center gap-3 motion-safe:duration-300">
                <Typography className="text-muted-foreground text-sm md:text-sm">
                  {entry.explanation}
                </Typography>
                <ButtonLink
                  href={addresses.entry(entry).path}
                  variant="link"
                  size="sm"
                >
                  深入瞭解
                  <IconArrowRight />
                </ButtonLink>
              </div>
            )}
          </Paper>
        }
        panel={
          <>
            <div className="text-muted-foreground flex items-center gap-3 text-sm">
              <span className="shrink-0">
                第 {index + 1}/{total} 題
              </span>
              <div
                role="progressbar"
                aria-label="答題進度"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={answeredCount}
                className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full"
              >
                <div
                  className="bg-primary h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500"
                  style={{ width: `${(answeredCount / total) * 100}%` }}
                />
              </div>
              <span className="shrink-0">估中 {score} 題</span>
            </div>
            <div
              role="group"
              aria-label="答案選項"
              className="grid grid-cols-2 gap-2 sm:gap-3"
            >
              {options.map((option, optionIndex) => {
                const result = getResult(option);
                const key = `${optionIndex + 1}`;
                return (
                  <Button
                    key={option}
                    variant="outline"
                    aria-keyshortcuts={key}
                    data-result={result}
                    disabled={isAnswered}
                    onClick={() => choose(option)}
                    className={cn(
                      'relative h-auto min-h-11 px-3 py-2 text-sm whitespace-normal sm:min-h-12 sm:px-4 sm:text-base pointer-fine:px-9',
                      isAnswered && 'disabled:opacity-40',
                      result === 'right' &&
                        'border-green-600 bg-green-600/10 text-green-700 disabled:opacity-100 dark:text-green-400',
                      // Only the chosen option moves: a pop when right, a shake when wrong
                      result === 'right' &&
                        isRight &&
                        'motion-safe:animate-pop',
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
            {/* Kept in place before the answer, so that nothing moves once it is given */}
            <div
              className={cn(
                'flex items-center justify-between gap-4',
                !isAnswered && 'invisible',
              )}
            >
              {/* The status above already reads it out */}
              <Typography
                as="span"
                aria-hidden
                className={cn(
                  'flex items-center gap-1.5 font-semibold',
                  isRight
                    ? 'text-green-700 dark:text-green-400'
                    : 'text-destructive',
                )}
              >
                {isAnswered && (isRight ? <IconCheck /> : <IconX />)}
                {isAnswered && (isRight ? '估中咗！' : '估錯咗！')}
              </Typography>
              <Button onClick={next} disabled={!isAnswered}>
                {isLast ? '睇結果' : '下一題'}
                <IconArrowRight />
              </Button>
            </div>
          </>
        }
      />
    </>
  );
};

// Read out by screen readers whenever it changes
const Status = ({ children }: { children: ReactNode }) => (
  <p role="status" className="sr-only">
    {children}
  </p>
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

const CONFETTI_COLOURS = [
  '#16a34a',
  '#dc2626',
  '#f59e0b',
  '#0ea5e9',
  '#ec4899',
];

// A low-discrepancy sequence spreads the pieces like random ones would, while
// keeping every render the same
const spread = (index: number, step: number) => (index * step) % 1;

const CONFETTI_SHAPES = [
  'h-3 w-1.5 rounded-[1px]',
  'size-2 rounded-[1px]',
  'size-2 rounded-full',
];

const confettiPieces = Array.from({ length: 40 }, (_, index) => {
  // Mostly upwards, up to 80° either side of straight up
  const angle = (spread(index, 0.618034) - 0.5) * ((160 * Math.PI) / 180);
  const distance = 4 + spread(index, 0.414214) * 6;

  return {
    className: CONFETTI_SHAPES[index % CONFETTI_SHAPES.length],
    style: {
      backgroundColor: CONFETTI_COLOURS[index % CONFETTI_COLOURS.length],
      '--confetti-x': `${(Math.sin(angle) * distance * 1.4).toFixed(2)}rem`,
      '--confetti-y': `${(-Math.cos(angle) * distance).toFixed(2)}rem`,
      '--confetti-delay': `${(spread(index, 0.732051) * 0.15).toFixed(2)}s`,
      '--confetti-duration': `${(1.6 + spread(index, 0.236068) * 0.8).toFixed(2)}s`,
      '--confetti-spin': `${(index % 2 ? 1 : -1) * (240 + (index % 5) * 90)}deg`,
    } as CSSProperties,
  };
});

// Bursts once from behind the score. With reduce motion, there is none.
const Confetti = () => (
  <div
    aria-hidden
    data-confetti
    className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
  >
    {confettiPieces.map(({ className, style }, index) => (
      <span
        key={index}
        className={cn(
          'motion-safe:animate-confetti absolute top-1/2 left-1/2 opacity-0',
          className,
        )}
        style={style}
      />
    ))}
  </div>
);
