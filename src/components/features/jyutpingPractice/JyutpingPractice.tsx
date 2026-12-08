import {
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { IconArrowRight } from '@tabler/icons-react';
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
  ROUND_LENGTH,
  startRound,
  submit,
  typeInput,
  type Mark,
  type Phrase,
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
export const JyutpingPractice = () => {
  const { state, retry } = useEntrySummaries('idioms');
  const phrases = useMemo(
    () => (state.status === 'ready' ? phrasesFromIdioms(state.summaries) : []),
    [state],
  );
  const [roundNumber, setRoundNumber] = useState(0);
  // The server has no storage, so the page's HTML has no best score
  const bestScore = useSyncExternalStore(
    bestScoreStore.subscribe,
    bestScoreStore.read,
    () => null,
  );

  return (
    <Section className="pt-0 md:pt-0 lg:pt-0">
      {state.status === 'ready' ? (
        // A new key starts a new round, with nothing kept from the last one
        <RoundBoard
          key={roundNumber}
          phrases={phrases}
          bestScore={bestScore}
          onRestart={() => setRoundNumber((number) => number + 1)}
        />
      ) : state.status === 'failed' ? (
        <Board>
          <Card className="h-full items-center justify-center gap-3 px-6 text-center">
            <LoadError />
            <Button
              variant="outline"
              onClick={() => void retry()}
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
// enough for the longest phrase answered wrong, which wraps on a phone.
const Board = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto flex h-[29rem] max-w-2xl flex-col md:h-[23rem]">
    {children}
  </div>
);

// An issue that says which reading looks wrong. What the reader typed is likely
// what they think is right, and they can change it before sending.
const getReportUrl = ({ text, jyutping }: Phrase, marks: Mark[]) =>
  getGithubNewIssueUrl({
    template: 'jyutping_error.md',
    title: `粵拼錯誤：${text}`,
    body: [
      `顯示嘅粵拼：${jyutping}，`,
      `正確嘅粵拼：${marks.map(({ typed }) => typed).join(' ')}，`,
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
      : [`「${characters[index]}」係 ${mark.expected}，唔係 ${mark.typed}。`],
  );
  return wrongs.length === 0 ? '答啱！' : `答錯！${wrongs.join('')}`;
};

type RoundBoardProps = {
  phrases: Phrase[];
  bestScore: number | null;
  onRestart: () => void;
};

const RoundBoard = ({ phrases, bestScore, onRestart }: RoundBoardProps) => {
  // The phrases are picked once, when the round starts
  const [round, setRound] = useState<Round>(() => startRound(phrases));
  const [isNewBest, setIsNewBest] = useState(false);
  const phraseId = useId();

  if (round.phase === 'finished') {
    const { score, total, message } = round;
    return (
      <>
        <Status>
          {`你答啱咗 ${score}/${total} 題。${message}${isNewBest ? '新紀錄！' : ''}`}
        </Status>
        <Board>
          <Card className="relative h-full items-center justify-center px-6 text-center">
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
              <Button size="xl" onClick={onRestart}>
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
  };

  const { phrase, number, total, isLast, answeredCount, score, streak, input } =
    round;
  const characters = [...phrase.text];
  const isAnswered = round.phase === 'answered';

  return (
    <>
      <Status>{isAnswered && announceResult(phrase, round.marks)}</Status>
      <Board>
        <Card className="relative h-full items-center justify-center gap-6 px-4 md:px-10">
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
          {/* Named after the phrase alone, so the syllables are not read out with
            it. A long phrase wraps on a narrow phone, a character at a time. */}
          <Typography
            variant="h2"
            id={phraseId}
            aria-label={phrase.text}
            className="flex flex-wrap justify-center gap-x-1.5 gap-y-3"
          >
            {characters.map((character, index) => {
              const syllable = isAnswered ? (
                <MarkedSyllable mark={round.marks[index]!} />
              ) : (
                round.syllables[index]?.typed
              );
              return (
                // The row under the character keeps its height while it is
                // empty, so the phrase does not move once typing starts
                <span
                  key={index}
                  className="grid grid-rows-[auto_minmax(--spacing(5),auto)] justify-items-center gap-1"
                >
                  {character}
                  {syllable && (
                    <span
                      aria-hidden
                      data-syllable
                      className="text-muted-foreground text-sm font-normal"
                    >
                      {syllable}
                    </span>
                  )}
                </span>
              );
            })}
          </Typography>
          <form
            className="flex w-full max-w-sm flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setRound(submit(round));
            }}
          >
            <div className="flex gap-2">
              <Input
                aria-label="粵拼"
                // The phrase is read out with the input for its reading
                aria-describedby={phraseId}
                value={input}
                onChange={(event) =>
                  setRound(typeInput(round, event.target.value))
                }
                disabled={isAnswered}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              <Button
                type="submit"
                disabled={round.phase !== 'asking' || !round.canSubmit}
              >
                提交
              </Button>
            </div>
            {/* Keeps its height once answered, with nothing in it */}
            <Typography variant="muted" className="min-h-5 text-center">
              {!isAnswered &&
                `${round.syllables.length}/${characters.length} 個字`}
            </Typography>
          </form>
          {/* Kept in place before the answer, so that nothing moves once it is given */}
          <div
            className={cn(
              'flex w-full max-w-sm items-center justify-between gap-4',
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
            <Button onClick={next} disabled={!isAnswered}>
              {isLast ? '睇結果' : '下一題'}
              <IconArrowRight />
            </Button>
          </div>
        </Card>
      </Board>
    </>
  );
};

// What the reader typed, marked, and the right syllable under a wrong one
const MarkedSyllable = ({ mark }: { mark: Mark }) => (
  <span className="flex flex-col items-center">
    <span
      data-result={mark.isRight ? 'right' : 'wrong'}
      className={cn(
        'inline-flex items-center gap-0.5',
        mark.isRight
          ? 'text-green-700 dark:text-green-400'
          : 'text-destructive line-through',
      )}
    >
      {mark.typed}
    </span>
    {!mark.isRight && (
      <span data-expected className="text-green-700 dark:text-green-400">
        {mark.expected}
      </span>
    )}
  </span>
);
