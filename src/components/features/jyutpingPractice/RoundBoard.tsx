import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/components/features/games/Status';
import { AnswerFooter } from '@/components/features/jyutpingPractice/AnswerFooter';
import { BoardCard } from '@/components/features/jyutpingPractice/Board';
import { CharacterColumn } from '@/components/features/jyutpingPractice/CharacterColumn';
import { FinishedBoard } from '@/components/features/jyutpingPractice/FinishedBoard';
import {
  announceResult,
  explainProblem,
  getReportUrl,
} from '@/components/features/jyutpingPractice/messages';
import { PhraseRow } from '@/components/features/jyutpingPractice/PhraseRow';
import { RoundProgress } from '@/components/features/jyutpingPractice/RoundProgress';
import { SyllableField } from '@/components/features/jyutpingPractice/SyllableField';
import { useBoardFocus } from '@/components/features/jyutpingPractice/useBoardFocus';
import {
  moveOn,
  moveTo,
  revealAnswer,
  shownProblems,
  startRound,
  submit,
  typeSyllables,
  type Phrase,
  type Round,
} from '@/lib/jyutpingGame';

type RoundBoardProps = {
  phrases: Phrase[];
  bestScore: number | null;
  // Saves the score of a round over, and says whether it is a new best
  saveScore: (score: number) => boolean;
  onRestart: () => void;
  isFocusedOnStart: boolean;
};

// A round, from its first phrase to its score
export const RoundBoard = ({
  phrases,
  bestScore,
  saveScore,
  onRestart,
  isFocusedOnStart,
}: RoundBoardProps) => {
  // The phrases are picked once, when the round starts
  const [round, setRound] = useState<Round>(() => startRound(phrases));
  const [isNewBest, setIsNewBest] = useState(false);
  const phraseId = useId();
  const problemId = useId();
  const { fieldRef, moveOnRef, restartRef, requestFocus, moveBetweenFields } =
    useBoardFocus(isFocusedOnStart);

  if (round.phase === 'finished') {
    return (
      <FinishedBoard
        round={round}
        bestScore={bestScore}
        isNewBest={isNewBest}
        onRestart={onRestart}
        restartRef={restartRef}
      />
    );
  }

  // Moves on, and saves the score once the round is over
  const next = () => {
    const nextRound = moveOn(round);
    if (nextRound.phase === 'finished') {
      setIsNewBest(saveScore(nextRound.score));
    }
    setRound(nextRound);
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
    setRound(typed);
    if (typed.phase === 'asking' && typed.asking.current !== index) {
      requestFocus({ target: 'field', index: typed.asking.current });
    }
  };

  const { question: phrase, progress } = round;
  const characters = [...phrase.text];
  const marks = round.phase === 'answered' ? round.answered.marks : null;
  const isAnswered = marks !== null;
  const typedSyllables =
    round.phase === 'asking' ? round.asking.syllables : null;
  const currentIndex = round.phase === 'asking' ? round.asking.current : -1;
  const firstWrongIndex = marks?.findIndex(({ isRight }) => !isRight) ?? -1;
  // Each field with a problem shows it, and the first one is explained
  const problems = shownProblems(round);
  const explainedIndex = problems.findIndex((problem) => problem !== null);
  const explained = problems[explainedIndex];

  return (
    <>
      <Status>{marks && announceResult(phrase, marks)}</Status>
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
          className="flex w-full flex-col items-center gap-4 md:gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            // To the button that moves on, or to the first problem
            const submitted = submit(round);
            setRound(submitted);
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
                      onFocus={() => setRound((round) => moveTo(round, index))}
                    />
                  )
                }
              />
            ))}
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
                requestFocus({ target: 'moveOn' });
              }}
              disabled={isAnswered}
            >
              睇答案
            </Button>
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
