import { useState, type ReactNode } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import { Section } from '@/components/Section';
import { LoadError } from '@/components/content/LoadError';
import { Paper } from '@/components/content/idioms/Paper';
import { useEntrySummariesQuery } from '@/hooks/useQuery';
import { addresses } from '@/lib/addresses';
import { createRound, getScoreMessage } from '@/lib/guessingGame';
import { cn } from '@/lib/utils';
import type { EntrySummary } from '@/configurations/types';

type Idiom = EntrySummary<'idioms'>;

// A round of questions on the idioms list page. The entries arrive in the browser,
// so the page's HTML only holds a placeholder and every visit gets its own round.
export const GuessingGame = () => {
  const { data, isError, refetch, isFetching } = useEntrySummariesQuery({
    contentType: 'idioms',
  });
  const [roundNumber, setRoundNumber] = useState(0);

  return (
    <Section
      id="guess"
      title="估一估"
      subtitle="歇後語上半句係謎面，揀出啱嘅下半句！"
      // The hero above already leaves room, and the header covers the top
      className="scroll-mt-16 pt-0 md:pt-0 lg:pt-0"
    >
      {data ? (
        // A new key starts a new round, with nothing kept from the last one
        <Round
          key={roundNumber}
          entries={data}
          onRestart={() => setRoundNumber((number) => number + 1)}
        />
      ) : isError ? (
        <Board
          paper={
            <Paper className={paperClassNames}>
              <LoadError />
              <Button
                variant="outline"
                onClick={() => refetch()}
                disabled={isFetching}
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
const Board = ({ paper, panel }: { paper: ReactNode; panel?: ReactNode }) => (
  <div className="mx-auto grid h-[33rem] max-w-4xl grid-rows-[19rem_1fr] gap-4 md:h-80 md:grid-cols-2 md:grid-rows-1 md:gap-8">
    {paper}
    <div className="flex min-h-0 flex-col justify-center gap-3 md:gap-4">
      {panel}
    </div>
  </div>
);

const paperClassNames =
  'h-full items-center justify-center gap-3 px-6 text-center md:px-10';

type RoundProps = {
  entries: Idiom[];
  onRestart: () => void;
};

const Round = ({ entries, onRestart }: RoundProps) => {
  // Picked once, when the round starts
  const [questions] = useState(() => createRound(entries));
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string>();
  const [score, setScore] = useState(0);

  const question = questions[index];

  if (!question) {
    return (
      <Board
        paper={
          <Paper className={paperClassNames}>
            <Typography className="text-muted-foreground">你估中咗</Typography>
            <Typography as="p" className="text-5xl font-bold md:text-6xl">
              {score}/{questions.length}
            </Typography>
            <Typography className="text-muted-foreground">題</Typography>
          </Paper>
        }
        panel={
          <div className="flex flex-col items-center gap-6 text-center">
            <Typography variant="h4" as="p">
              {getScoreMessage(score, questions.length)}
            </Typography>
            <Button size="xl" onClick={onRestart}>
              再玩一次
            </Button>
          </div>
        }
      />
    );
  }

  const { entry, options } = question;
  const isAnswered = choice !== undefined;
  const isRight = choice === entry.answer;
  const isLast = index === questions.length - 1;

  const choose = (option: string) => {
    setChoice(option);
    if (option === entry.answer) {
      setScore((score) => score + 1);
    }
  };

  const next = () => {
    setChoice(undefined);
    setIndex((index) => index + 1);
  };

  const getResult = (option: string) => {
    if (!isAnswered) {
      return undefined;
    }
    if (option === entry.answer) {
      return 'right';
    }
    return option === choice ? 'wrong' : undefined;
  };

  return (
    <Board
      paper={
        <Paper className={paperClassNames}>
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
            <>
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
            </>
          )}
        </Paper>
      }
      panel={
        <>
          <div className="text-muted-foreground flex justify-between text-sm">
            <span>
              第 {index + 1}/{questions.length} 題
            </span>
            <span>估中 {score} 題</span>
          </div>
          <div
            role="group"
            aria-label="答案選項"
            className="grid grid-cols-2 gap-2 sm:gap-3"
          >
            {options.map((option) => {
              const result = getResult(option);
              return (
                <Button
                  key={option}
                  variant="outline"
                  data-result={result}
                  disabled={isAnswered}
                  onClick={() => choose(option)}
                  className={cn(
                    'h-auto min-h-11 px-3 py-2 text-sm whitespace-normal sm:min-h-12 sm:px-4 sm:text-base',
                    isAnswered && 'disabled:opacity-40',
                    result === 'right' &&
                      'border-green-600 bg-green-600/10 text-green-700 disabled:opacity-100 dark:text-green-400',
                    result === 'wrong' &&
                      'border-destructive bg-destructive/10 text-destructive disabled:opacity-100',
                  )}
                >
                  {option}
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
            <Typography
              as="span"
              className={cn(
                'font-semibold',
                isRight
                  ? 'text-green-700 dark:text-green-400'
                  : 'text-destructive',
              )}
            >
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
  );
};
