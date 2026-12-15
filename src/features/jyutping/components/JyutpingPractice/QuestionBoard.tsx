import { useEffect, useId, useMemo, useState } from 'react';
import { IconVolume } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import type { useBoardFocus } from '@/features/jyutping/hooks/useBoardFocus';
import { explainAnswer } from '@/features/jyutping/lib/answerExplanations';
import {
  moveOn,
  moveTo,
  phraseId as getPhraseId,
  readingOf,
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
import { createPhrasePlayer } from '@/features/jyutping/lib/syllableAudio';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import type { Teaching } from '@/features/jyutping/lib/warmUp';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from '@/lib/dataFile';
import { cn } from '@/lib/utils';
import { AnswerFooter } from './AnswerFooter';
import { BoardCard } from './Board';
import { CharacterColumn } from './CharacterColumn';
import { MeaningNote } from './MeaningNote';
import { PhraseRow } from './PhraseRow';
import { RoundProgress } from './RoundProgress';
import { SyllableField } from './SyllableField';
import { TeachingNote } from './TeachingNote';

type QuestionBoardProps = {
  round: Exclude<Round, { phase: 'finished' }>;
  play: (move: (round: Round) => Round) => void;
  focus: ReturnType<typeof useBoardFocus>;
  // Follows the result, if there is anything to add
  getNote?: (isRight: boolean) => string;
  teaching?: Teaching; // In a warm-up
};

// A phrase of a round, asked and then answered
export const QuestionBoard = ({
  round,
  play,
  focus: { fieldRef, moveOnRef, requestFocus, moveBetweenFields },
  getNote,
  teaching,
}: QuestionBoardProps) => {
  const phraseId = useId();
  const problemId = useId();
  const tipId = useId();
  // Reads the phrase aloud. It stops once the reader moves on, switches rounds,
  // or leaves.
  const [player] = useState(createPhrasePlayer);
  const currentPhraseId = getPhraseId(round.question);
  useEffect(() => player.stop, [player, currentPhraseId]);
  // Only for explaining an answer, so the game goes on without them
  const { state: syllables } = useDataFile<SyllableDictionary>(
    dataAddresses.syllables,
  );
  const readings = useMemo(
    () =>
      syllables.status === 'ready'
        ? indexSyllables(syllables.data).readings
        : undefined,
    [syllables],
  );

  // Moves on, to the next phrase or to the score
  const next = () => {
    player.stop();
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
  const explanations = marks ? explainAnswer(phrase, marks, readings) : [];
  const hasExplanations = explanations.length > 0;
  const listen = () => player.play(readingOf(phrase));
  const typedSyllables =
    round.phase === 'asking' ? round.asking.syllables : null;
  const currentIndex = round.phase === 'asking' ? round.asking.current : -1;
  const firstWrongIndex = marks?.findIndex(({ isRight }) => !isRight) ?? -1;
  // Each field with a problem shows it, and the first one is explained
  const problems = shownProblems(round);
  const explainedIndex = problems.findIndex((problem) => problem !== null);
  const explained = problems[explainedIndex];
  // Read out with a field: what its question teaches, then its problem
  const describedBy = (index: number) =>
    [teaching && tipId, index === explainedIndex && problemId]
      .filter(Boolean)
      .join(' ') || undefined;
  const note =
    round.phase === 'answered' ? (getNote?.(round.isRight) ?? '') : '';

  return (
    <>
      <Status>
        {marks &&
          [
            announceResult(phrase, marks),
            ...explanations,
            teaching?.takeaway,
            note,
          ].join('')}
      </Status>
      <BoardCard
        isTall={teaching !== undefined}
        // Room for a phrase of 4 characters on most phones
        className="relative items-center justify-center gap-5 px-3 md:gap-6 md:px-10"
        footer={
          isAnswered &&
          phrase.meaning && <MeaningNote meaning={phrase.meaning} />
        }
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
        {teaching && (
          <TeachingNote
            id={tipId}
            teaching={teaching}
            isAnswered={isAnswered}
          />
        )}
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
                      aria-describedby={describedBy(index)}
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
          {/* Once answered, why it is wrong takes the place of the buttons,
              moving 聽讀音 beside the button that moves on, so that nothing
              moves unless it needs more room */}
          <div className="grid w-full place-items-center *:col-start-1 *:row-start-1">
            {/* Enter in a field submits, as the form's only submit button. The
                two are as wide as each other. */}
            <div
              className={cn(
                'grid w-full max-w-72 grid-cols-[1fr_1fr_auto] gap-2',
                // At once, where a button would fade out under the text
                hasExplanations && 'invisible *:transition-none',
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
              {/* Reads the reading aloud: a hint while asking, which costs
                  nothing, and still there once answered unless explanations
                  take this row */}
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                aria-label="聽讀音"
                aria-hidden={hasExplanations || undefined}
                disabled={hasExplanations}
                onClick={listen}
              >
                <IconVolume />
              </Button>
            </div>
            {hasExplanations && (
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
                  onListen: hasExplanations ? listen : undefined,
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
