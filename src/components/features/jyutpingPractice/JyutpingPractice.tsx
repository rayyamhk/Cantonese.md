import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { IconArrowRight, IconCheck, IconX } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import { Section } from '@/components/Section';
import { LoadError } from '@/components/content/LoadError';
import {
  formatBestScore,
  RoundBestScore,
} from '@/components/features/games/BestScore';
import { Confetti } from '@/components/features/games/Confetti';
import { StreakBadge } from '@/components/features/games/FeatBadge';
import { ProgressBar } from '@/components/features/games/ProgressBar';
import { Status } from '@/components/features/games/Status';
import { useEntrySummaries } from '@/hooks/useEntrySummaries';
import {
  moveOn,
  moveTo,
  revealAnswer,
  ROUND_LENGTH,
  shownProblems,
  startRound,
  submit,
  typeSyllables,
  type Mark,
  type Phrase,
  type Problem,
  type Round,
} from '@/lib/jyutpingGame';
import { createBestScore } from '@/lib/bestScore';
import { phrasesFromIdioms } from '@/lib/jyutpingPhrases';
import { cn, getGithubNewIssueUrl } from '@/lib/utils';

const bestScoreStore = createBestScore({
  key: 'jyutping-best-score',
  roundLength: ROUND_LENGTH,
});

// A round of 粵拼練習. The idioms arrive in the browser, so the page's HTML only
// holds a placeholder and every visit gets its own round.
export const JyutpingPractice = ({ className }: { className?: string }) => {
  const { state, retry } = useEntrySummaries('idioms');
  const phrases = useMemo(
    () => (state.status === 'ready' ? phrasesFromIdioms(state.summaries) : []),
    [state],
  );
  const [roundNumber, setRoundNumber] = useState(0);
  // The button that had the focus is gone once the idioms arrive
  const [hasRetried, setHasRetried] = useState(false);
  // The server has no storage, so the page's HTML has no best score
  const bestScore = useSyncExternalStore(
    bestScoreStore.subscribe,
    bestScoreStore.read,
    () => null,
  );

  return (
    <Section className={cn('pt-0 md:pt-0 lg:pt-0', className)}>
      {state.status === 'ready' ? (
        // A new key starts a new round, with nothing kept from the last one
        <RoundBoard
          key={roundNumber}
          phrases={phrases}
          bestScore={bestScore}
          onRestart={() => setRoundNumber((number) => number + 1)}
          // Only a round the reader asked for takes the focus, not the first one
          isFocusedOnStart={roundNumber > 0 || hasRetried}
        />
      ) : state.status === 'failed' ? (
        <Board>
          <Card
            className={cn(
              boardClassName,
              'items-center justify-center gap-3 px-6 text-center',
            )}
          >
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
          </Card>
        </Board>
      ) : (
        <Board>
          <Skeleton className="h-full rounded-4xl" />
        </Board>
      )}
    </Section>
  );
};

// The same size whatever it shows, so that nothing below it moves. Just tall
// enough for a phrase answered wrong, which shows two lines under it.
const Board = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto flex h-[21rem] max-w-2xl flex-col md:h-[22rem]">
    {children}
  </div>
);

// Shaded towards the bottom, so that the board stands out from the page
const boardClassName = 'h-full bg-linear-to-b from-card to-muted/60';

// An issue that says which reading looks wrong. What the reader typed is likely
// what they think is right, and they can change it before sending. A syllable
// they did not type is given as shown.
const getReportUrl = ({ text, jyutping }: Phrase, marks: Mark[]) =>
  getGithubNewIssueUrl({
    template: 'jyutping_error.md',
    title: `粵拼錯誤：${text}`,
    body: [
      `顯示嘅粵拼：${jyutping}，`,
      `正確嘅粵拼：${marks.map(({ typed, expected }) => typed || expected).join(' ')}，`,
      '出處：粵拼練習。',
    ].join('\n'),
  });

// Read out once answered: each wrong syllable, with its character and the
// right reading, since the syllables under the characters are not read out
const announceResult = ({ text }: Phrase, marks: Mark[]) => {
  const characters = [...text];
  const wrongs = marks.flatMap((mark, index) =>
    mark.isRight
      ? []
      : [
          `「${characters[index]}」係 ${mark.expected}${mark.typed && `，唔係 ${mark.typed}`}。`,
        ],
  );
  return wrongs.length === 0 ? '答啱！' : `答錯！${wrongs.join('')}`;
};

// What keeps a field from holding a syllable, after the character it is under
const problemMessages: Record<Problem, string> = {
  empty: '未打粵拼',
  noTone: '未有聲調，喺尾加 1 至 6',
  badTone: '嘅聲調要係 1 至 6',
  tooLong: '嘅粵拼最多 7 個字母',
  noLetters: '要先打字母，再打聲調',
  notLetters: '只可以打字母同聲調',
};

type FocusTarget =
  { target: 'field'; index: number } | { target: 'moveOn' | 'restart' };

// Where the caret goes in a field it moves to: at the end, coming back to
// it, and at the start, going on to it
type Caret = 'start' | 'end';

type RoundBoardProps = {
  phrases: Phrase[];
  bestScore: number | null;
  onRestart: () => void;
  isFocusedOnStart: boolean;
};

const RoundBoard = ({
  phrases,
  bestScore,
  onRestart,
  isFocusedOnStart,
}: RoundBoardProps) => {
  // The phrases are picked once, when the round starts
  const [round, setRound] = useState<Round>(() => startRound(phrases));
  const [isNewBest, setIsNewBest] = useState(false);
  const phraseId = useId();
  const problemId = useId();

  // Each move asks for the focus to follow it, once the board shows where it
  // goes: the field after a syllable typed, the first field of a new phrase,
  // then the button that moves on from the answer. Enter submits in a field
  // and presses the button, so it plays a whole round.
  const fieldRefs = useRef<(HTMLInputElement | null)[]>([]);
  const moveOnRef = useRef<HTMLButtonElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);
  const focusField = (index: number, caret: Caret = 'end') => {
    const field = fieldRefs.current[index];
    if (field) {
      // The row brings the field to its middle itself
      field.focus({ preventScroll: true });
      const at = caret === 'start' ? 0 : field.value.length;
      field.setSelectionRange(at, at);
    }
  };
  // A new request is a new object, so asking twice for the same place still
  // moves the focus there
  const [focusRequest, setFocusRequest] = useState<FocusTarget | null>(
    isFocusedOnStart ? { target: 'field', index: 0 } : null,
  );
  useEffect(() => {
    if (focusRequest?.target === 'field') {
      focusField(focusRequest.index);
    } else if (focusRequest) {
      const targets = { moveOn: moveOnRef, restart: restartRef };
      targets[focusRequest.target].current?.focus();
    }
  }, [focusRequest]);

  if (round.phase === 'finished') {
    const { score, total, message } = round;
    return (
      <>
        <Status>
          {`你答啱咗 ${score}/${total} 題。${message}${isNewBest ? '新紀錄！' : ''}`}
        </Status>
        <Board>
          <Card
            className={cn(
              boardClassName,
              'relative items-center justify-center px-6 text-center',
            )}
          >
            {round.isCelebrated && <Confetti />}
            {/* Positioned, so that all of it shows above the confetti */}
            <div className="relative flex flex-col items-center gap-6">
              <div className="flex flex-col items-center gap-1">
                <Typography className="text-muted-foreground">
                  你答啱咗
                </Typography>
                <Typography as="p" className="text-5xl font-bold md:text-6xl">
                  {score}/{total}
                </Typography>
                <Typography className="text-muted-foreground">題</Typography>
              </div>
              <Typography variant="h4" as="p">
                {message}
              </Typography>
              <RoundBestScore
                bestScore={bestScore}
                isNewBest={isNewBest}
                roundLength={ROUND_LENGTH}
              />
              <Button ref={restartRef} size="xl" onClick={onRestart}>
                再玩一次
              </Button>
            </div>
          </Card>
        </Board>
      </>
    );
  }

  // Moves on, and saves the score once the round is over
  const next = () => {
    const nextRound = moveOn(round);
    if (nextRound.phase === 'finished') {
      setIsNewBest(bestScoreStore.save(nextRound.score));
    }
    setRound(nextRound);
    setFocusRequest(
      nextRound.phase === 'finished'
        ? { target: 'restart' }
        : { target: 'field', index: 0 },
    );
  };

  const { phrase, number, total, isLast, answeredCount, score, streak } = round;
  const characters = [...phrase.text];
  const isAnswered = round.phase === 'answered';
  const typedSyllables = round.phase === 'asking' ? round.syllables : null;
  const currentIndex = round.phase === 'asking' ? round.current : -1;
  const firstWrongIndex = isAnswered
    ? round.marks.findIndex(({ isRight }) => !isRight)
    : -1;
  // Each field with a problem shows it, and the first one is explained
  const problems = shownProblems(round);
  const explainedIndex = problems.findIndex((problem) => problem !== null);
  const explained = problems[explainedIndex];

  // Typing or pasting fills the fields from this one on, and the focus follows
  // the syllables typed
  const type = (index: number, text: string) => {
    const typed = typeSyllables(round, index, text);
    setRound(typed);
    if (typed.phase === 'asking' && typed.current !== index) {
      setFocusRequest({ target: 'field', index: typed.current });
    }
  };

  // Backspace in an empty field, and the arrow keys at a field's ends, go on
  // to the field beside it
  const moveBetweenFields = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    const isAtStart = selectionStart === 0 && selectionEnd === 0;
    const isAtEnd = selectionStart === value.length;
    const step =
      (event.key === 'Backspace' && value === '') ||
      (event.key === 'ArrowLeft' && isAtStart)
        ? -1
        : event.key === 'ArrowRight' && isAtEnd
          ? 1
          : 0;
    const to = index + step;
    if (step !== 0 && to >= 0 && to < characters.length) {
      event.preventDefault();
      focusField(to, step < 0 ? 'end' : 'start');
    }
  };

  return (
    <>
      <Status>{isAnswered && announceResult(phrase, round.marks)}</Status>
      <Board>
        <Card
          className={cn(
            boardClassName,
            // Room for a phrase of 4 characters on most phones
            'relative items-center justify-center gap-5 px-3 md:gap-6 md:px-10',
          )}
        >
          {/* In the corners, above the rest even when the board is full */}
          {bestScore !== null && (
            <span className="text-muted-foreground absolute top-2.5 left-4 text-xs md:left-6">
              {formatBestScore(bestScore, ROUND_LENGTH)}
            </span>
          )}
          <StreakBadge
            streak={streak}
            className="absolute top-2 right-3 md:right-5"
          />
          <div className="text-muted-foreground flex w-full items-center gap-3 text-sm">
            <span className="shrink-0">
              第 {number}/{total} 題
            </span>
            <ProgressBar answeredCount={answeredCount} total={total} />
            <span className="shrink-0">答啱 {score} 題</span>
          </div>
          {/* The fields under it are named after each character */}
          <Typography variant="h2" id={phraseId} className="sr-only">
            {phrase.text}
          </Typography>
          <form
            className="flex w-full flex-col items-center gap-4 md:gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              // To the button that moves on, or to the first problem
              const submitted = submit(round);
              setRound(submitted);
              setFocusRequest(
                submitted.phase === 'asking'
                  ? { target: 'field', index: submitted.current }
                  : { target: 'moveOn' },
              );
            }}
          >
            <PhraseRow
              labelledBy={phraseId}
              text={phrase.text}
              // The one being typed, the first wrong one once answered, or else
              // the last, where typing ended
              centredIndex={
                [currentIndex, firstWrongIndex].find((index) => index >= 0) ??
                characters.length - 1
              }
              // Typing after a swipe brings the row back, as does a wider
              // syllable once answered
              version={`${round.phase} ${currentIndex} ${typedSyllables?.map(({ typed }) => typed).join(' ')}`}
              isReviewed={isAnswered}
            >
              {characters.map((character, index) => {
                const mark = isAnswered ? round.marks[index] : undefined;
                // Tapping a character goes to its field
                const Column = typedSyllables ? 'label' : 'span';
                return (
                  // The row under the character keeps its height once
                  // answered, so the phrase does not move
                  <Column
                    key={index}
                    data-current={index === currentIndex || undefined}
                    className="group/character grid grid-rows-[auto_minmax(--spacing(8),auto)] justify-items-center gap-2"
                  >
                    <CharacterBox mark={mark}>{character}</CharacterBox>
                    {typedSyllables ? (
                      <Input
                        ref={(field) => {
                          fieldRefs.current[index] = field;
                        }}
                        aria-label={`「${character}」嘅粵拼`}
                        aria-invalid={problems[index] ? true : undefined}
                        aria-describedby={
                          index === explainedIndex ? problemId : undefined
                        }
                        value={typedSyllables[index]!.typed}
                        onChange={(event) => type(index, event.target.value)}
                        onKeyDown={(event) => moveBetweenFields(index, event)}
                        onFocus={() =>
                          setRound((round) => moveTo(round, index))
                        }
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        // 16px, or a phone zooms in on it
                        className="h-8 w-17 rounded-lg px-0 text-center text-base font-normal tracking-tight md:text-base"
                      />
                    ) : (
                      mark && (
                        <span
                          aria-hidden
                          data-syllable
                          className="text-muted-foreground text-sm font-normal"
                        >
                          <MarkedSyllable mark={mark} />
                        </span>
                      )
                    )}
                  </Column>
                );
              })}
            </PhraseRow>
            {/* Enter in a field submits, as the form's only submit button. The
                two are as wide as each other. */}
            <div className="grid w-full max-w-64 grid-cols-2 gap-2">
              <Button
                type="submit"
                size="lg"
                // An answer that is not ready is explained, not graded
                disabled={isAnswered}
              >
                提交
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setRound(revealAnswer(round));
                  setFocusRequest({ target: 'moveOn' });
                }}
                disabled={isAnswered}
              >
                睇答案
              </Button>
            </div>
          </form>
          {/* Kept in place before the answer, so that nothing moves once it is
              given. Until then, it holds what keeps the answer from being given. */}
          <div className="grid w-full max-w-sm *:col-start-1 *:row-start-1">
            <p
              id={problemId}
              aria-live="polite"
              className="text-destructive self-center text-center text-sm"
            >
              {explained &&
                `「${characters[explainedIndex]}」${problemMessages[explained]}`}
            </p>
            <div
              className={cn(
                'flex items-center justify-between gap-4',
                !isAnswered && 'invisible',
              )}
            >
              <div className="flex flex-col gap-1">
                {/* The status above already reads it out */}
                <Typography
                  as="span"
                  aria-hidden
                  className={cn(
                    'flex items-center gap-1.5 font-semibold',
                    isAnswered && round.isRight
                      ? 'text-green-700 dark:text-green-400'
                      : 'text-destructive',
                  )}
                >
                  {isAnswered && <ResultMark isRight={round.isRight} />}
                  {isAnswered && (round.isRight ? '答啱！' : '答錯！')}
                </Typography>
                {isAnswered && (
                  <Link
                    href={getReportUrl(phrase, round.marks)}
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
                onClick={next}
                disabled={!isAnswered}
                className="transition-colors"
              >
                {isLast ? '睇結果' : '下一題'}
                <IconArrowRight />
              </Button>
            </div>
          </div>
        </Card>
      </Board>
    </>
  );
};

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
const PhraseRow = ({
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

// A tick or a cross, so that colour is not the only sign
const ResultMark = ({
  isRight,
  ...props
}: { isRight: boolean } & ComponentProps<typeof IconCheck>) =>
  isRight ? (
    <IconCheck data-mark="right" {...props} />
  ) : (
    <IconX data-mark="wrong" {...props} />
  );
