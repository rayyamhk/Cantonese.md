import { useEffect, useId, useMemo, useRef } from 'react';
import { IconVolume } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import { AssistKeyboard } from '@/features/jyutping/components/AssistKeyboard';
import { AssistKeyboardSwitch } from '@/features/jyutping/components/AssistKeyboardSwitch';
import type { AssistSwitch } from '@/features/jyutping/hooks/useAssistSwitch';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import type { useBoardFocus } from '@/features/jyutpingPractice/hooks/useBoardFocus';
import { explainAnswer } from '@/features/jyutpingPractice/lib/answerExplanations';
import {
  deleteLetters,
  moveOn,
  moveTo,
  phraseId as getPhraseId,
  readingOf,
  revealAnswer,
  shownProblems,
  submit,
  typePiece,
  typeSyllables,
  type Round,
} from '@/features/jyutpingPractice/lib/jyutpingGame';
import {
  announceResult,
  explainProblem,
  getReportUrl,
} from '@/features/jyutpingPractice/lib/messages';
import type { Teaching } from '@/features/jyutpingPractice/lib/warmUp';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from '@/lib/dataFile';
import { useSyllableAudio } from '@/lib/syllableAudio';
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
  assist: AssistSwitch;
  // Follows the result, if there is anything to add
  getNote?: (isRight: boolean) => string;
  teaching?: Teaching; // In a warm-up
};

// A phrase of a round, asked and then answered
export const QuestionBoard = ({
  round,
  play,
  focus: { fieldRef, moveOnRef, requestFocus, moveBetweenFields },
  assist,
  getNote,
  teaching,
}: QuestionBoardProps) => {
  const formRef = useRef<HTMLFormElement>(null);
  const phraseId = useId();
  const problemId = useId();
  const tipId = useId();
  // Reads the phrase aloud. It stops once the reader moves on, switches rounds,
  // or leaves.
  const { play: playAudio, stop: stopAudio } = useSyllableAudio();
  const currentPhraseId = getPhraseId(round.question);
  useEffect(() => stopAudio, [stopAudio, currentPhraseId]);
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
    stopAudio();
    const nextRound = moveOn(round);
    play(moveOn);
    requestFocus(
      nextRound.phase === 'finished'
        ? { target: 'restart' }
        : { target: 'field', index: 0 },
    );
  };

  // Plays a move in the fields made from field `from`, and the focus follows
  // it to another field
  const playInFields = (move: (round: Round) => Round, from: number) => {
    const moved = move(round);
    play(move);
    if (moved.phase === 'asking' && moved.asking.current !== from) {
      requestFocus({ target: 'field', index: moved.asking.current });
    }
  };

  // Typing or pasting fills the fields from this one on, and the focus follows
  // the syllables typed
  const type = (index: number, text: string) =>
    playInFields((round) => typeSyllables(round, index, text), index);

  const { question: phrase, progress } = round;
  const characters = [...phrase.text];
  const marks = round.phase === 'answered' ? round.answered.marks : null;
  const isAnswered = marks !== null;
  const explanations = marks ? explainAnswer(phrase, marks, readings) : [];
  const listen = () => playAudio(readingOf(phrase));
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
          ref={formRef}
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
          <div className="flex w-full flex-col items-center gap-2">
            {/* Two helps that cost nothing, and stay in the same place once
                answered: reading the reading aloud, and the assist keyboard.
                The switch is here, above the characters, as below the board
                a phone would not show it without scrolling. */}
            <div className="flex items-center justify-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={listen}
              >
                <IconVolume />
                聽讀音
              </Button>
              <AssistKeyboardSwitch
                {...assist}
                // As plain as 聽讀音 beside it, until pressed
                className="text-muted-foreground hover:text-foreground dark:not-aria-pressed:hover:bg-muted/50 h-8 gap-1 border-transparent bg-transparent px-3 text-sm [&_svg]:size-4"
              />
            </div>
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
                        // The assist keyboard takes the place of the phone's
                        inputMode={assist.isOn ? 'none' : undefined}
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
          </div>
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
      {/* Below the board, so that the board keeps its size */}
      {assist.isOn && (
        <div className="mx-auto w-full max-w-md">
          {/* Types under the current character, and the focus follows it
              from field to field, as typing does. Once answered, it stays in
              place, doing nothing until the next phrase. */}
          <AssistKeyboard
            text={typedSyllables?.[currentIndex]?.typed ?? ''}
            disabled={isAnswered}
            onPiece={(piece) =>
              playInFields((round) => typePiece(round, piece), currentIndex)
            }
            onBackspace={(count) =>
              playInFields((round) => deleteLetters(round, count), currentIndex)
            }
            onSubmit={() => formRef.current?.requestSubmit()}
          />
        </div>
      )}
    </>
  );
};
