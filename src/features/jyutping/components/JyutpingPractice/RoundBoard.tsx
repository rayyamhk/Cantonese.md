import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { RoundEnd } from '@/features/games/components/RoundEnd';
import { Status } from '@/features/games/components/Status';
import type { ReadyRounds } from '@/features/games/hooks/useRounds';
import { getMistakeNote } from '@/features/games/lib/mistakeMessages';
import { useBoardFocus } from '@/features/jyutping/hooks/useBoardFocus';
import { useDataFile } from '@/features/jyutping/hooks/useDataFile';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { explainAnswer } from '@/features/jyutping/lib/answerExplanations';
import {
  getScoreMessage,
  moveOn,
  moveTo,
  revealAnswer,
  shownProblems,
  submit,
  typeSyllables,
  type Round,
} from '@/features/jyutping/lib/jyutpingGame';
import {
  announceResult,
  explainProblem,
  getReportUrl,
} from '@/features/jyutping/lib/messages';
import { dataAddresses } from '@/lib/addresses';
import { cn } from '@/lib/utils';
import { AnswerFooter } from './AnswerFooter';
import { BoardCard } from './Board';
import { CharacterColumn } from './CharacterColumn';
import { PhraseRow } from './PhraseRow';
import { RoundProgress } from './RoundProgress';
import { SyllableField } from './SyllableField';

// A round, from its first phrase to its score
export const RoundBoard = ({ rounds }: { rounds: ReadyRounds<Round> }) => {
  const {
    round,
    play,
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
  const phraseId = useId();
  const problemId = useId();
  const { fieldRef, moveOnRef, restartRef, requestFocus, moveBetweenFields } =
    useBoardFocus(isFocusedOnStart);
  // Only for explaining an answer, so the game goes on without them
  const { state: accepted } = useDataFile<AcceptedReadings>(
    dataAddresses.acceptedReadings,
  );

  if (round.phase === 'finished') {
    return (
      <RoundEnd
        verb="答啱"
        round={round}
        message={getScoreMessage(round.score, round.total)}
        bestScore={bestScore}
        isNewBest={isNewBest}
        restart={restart}
        restartRef={restartRef}
        mistakes={
          isOfMistakes
            ? { count: mistakeCount, playAll: () => switchTo('all') }
            : null
        }
      >
        {({ score, summary }) => (
          <BoardCard className="relative items-center justify-center px-6 text-center">
            {score}
            {summary}
          </BoardCard>
        )}
      </RoundEnd>
    );
  }

  // Moves on, to the next phrase or to the score
  const next = () => {
    const nextRound = moveOn(round);
    play(moveOn);
    requestFocus(
      nextRound.phase === 'finished'
        ? { target: 'restart' }
        : { target: 'field', index: 0 },
    );
  };

  // Typing or pasting fills the fields from this one on, and the focus follows
  // the syllables typed
  const type = (index: number, text: string) => {
    const typed = typeSyllables(round, index, text);
    play((round) => typeSyllables(round, index, text));
    if (typed.phase === 'asking' && typed.asking.current !== index) {
      requestFocus({ target: 'field', index: typed.asking.current });
    }
  };

  const { question: phrase, progress } = round;
  const characters = [...phrase.text];
  const marks = round.phase === 'answered' ? round.answered.marks : null;
  const isAnswered = marks !== null;
  const readings = accepted.status === 'ready' ? accepted.data : undefined;
  const explanations = marks ? explainAnswer(phrase, marks, readings) : [];
  const typedSyllables =
    round.phase === 'asking' ? round.asking.syllables : null;
  const currentIndex = round.phase === 'asking' ? round.asking.current : -1;
  const firstWrongIndex = marks?.findIndex(({ isRight }) => !isRight) ?? -1;
  // Each field with a problem shows it, and the first one is explained
  const problems = shownProblems(round);
  const explainedIndex = problems.findIndex((problem) => problem !== null);
  const explained = problems[explainedIndex];
  // How far the phrase is from leaving the bank
  const note =
    isOfMistakes && round.phase === 'answered'
      ? getMistakeNote(round.isRight, rightAnswersNeeded)
      : '';

  return (
    <>
      <Status>
        {marks &&
          [announceResult(phrase, marks), ...explanations, note].join('')}
      </Status>
      <BoardCard
        // Room for a phrase of 4 characters on most phones
        className="relative items-center justify-center gap-5 px-3 md:gap-6 md:px-10"
      >
        <RoundProgress
          streak={progress.streak}
          number={progress.number}
          total={progress.total}
          answeredCount={progress.answeredCount}
          score={progress.score}
        />
        {/* The fields under it are named after each character */}
        <Typography variant="h2" id={phraseId} className="sr-only">
          {phrase.text}
        </Typography>
        <form
          // Into the card's padding, as a line of explanation just fills it on
          // phones, and some systems draw the same text wider
          className="-mx-2.5 flex flex-col items-center gap-4 self-stretch md:gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            // To the button that moves on, or to the first problem
            const submitted = submit(round);
            play(submit);
            requestFocus(
              submitted.phase === 'asking'
                ? { target: 'field', index: submitted.asking.current }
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
            {characters.map((character, index) => (
              <CharacterColumn
                key={index}
                character={character}
                isCurrent={index === currentIndex}
                mark={marks?.[index]}
                field={
                  typedSyllables && (
                    <SyllableField
                      ref={fieldRef(index)}
                      character={character}
                      isInvalid={Boolean(problems[index])}
                      aria-describedby={
                        index === explainedIndex ? problemId : undefined
                      }
                      value={typedSyllables[index]!.typed}
                      onChange={(event) => type(index, event.target.value)}
                      onKeyDown={(event) => moveBetweenFields(index, event)}
                      onFocus={() => play((round) => moveTo(round, index))}
                    />
                  )
                }
              />
            ))}
          </PhraseRow>
          {/* Once answered, why it is wrong takes the place of the buttons, which
              do nothing then, so that nothing moves unless it needs more room */}
          <div className="grid w-full place-items-center *:col-start-1 *:row-start-1">
            {/* Enter in a field submits, as the form's only submit button. The
                two are as wide as each other. */}
            <div
              className={cn(
                'grid w-full max-w-64 grid-cols-2 gap-2',
                // At once, where a button would fade out under the text
                explanations.length > 0 && 'invisible *:transition-none',
              )}
            >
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
                  play(revealAnswer);
                  requestFocus({ target: 'moveOn' });
                }}
                disabled={isAnswered}
              >
                睇答案
              </Button>
            </div>
            {explanations.length > 0 && (
              // The status above already reads them out
              <div aria-hidden className="text-center">
                {explanations.map((explanation) => (
                  <Typography
                    key={explanation}
                    // Two lines are as tall as the buttons. On the narrowest
                    // phones, only one that names many characters wraps.
                    variant="label"
                    className="text-xs leading-5 font-normal min-[360px]:text-sm"
                  >
                    {explanation}
                  </Typography>
                ))}
              </div>
            )}
          </div>
        </form>
        <AnswerFooter
          problemId={problemId}
          problem={
            explained
              ? explainProblem(characters[explainedIndex]!, explained)
              : null
          }
          answer={
            round.phase === 'answered'
              ? {
                  isRight: round.isRight,
                  note,
                  reportUrl: getReportUrl(phrase, round.answered.marks),
                }
              : null
          }
          isLast={progress.isLast}
          onMoveOn={next}
          moveOnRef={moveOnRef}
        />
      </BoardCard>
    </>
  );
};
