import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import { Status } from '@/features/games/components/Status';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  type Difficulty,
  followPath,
  getResult,
  getRoute,
  giveUp,
  goBackTo,
  type Judgement,
  judgeStep,
  type Ladder,
  type LadderMap,
  pickLadder,
  type Rung,
  showHint,
  type Step,
  takeStep,
  undoStep,
} from '@/features/jyutping/lib/jyutpingLadder';
import {
  announceBranch,
  announceChoice,
  announceEnd,
  announceGoBack,
  announceLadder,
  announceStep,
  announceUndo,
  describeChange,
  describeHint,
  explainRefusal,
} from '@/features/jyutping/lib/ladderMessages';
import { CharacterField } from './CharacterField';
import { DifficultyPicker } from './DifficultyPicker';
import { LadderBranches } from './LadderBranches';
import { LadderClock } from './LadderClock';
import { LadderEnd } from './LadderEnd';
import { LadderRouteLine } from './LadderRouteLine';
import { RungRow } from './RungRow';

// Where the focus goes after a move: back to the box, to the first reading to
// pick, or to 下一條. Enter adds a step in the box and presses a button, so a
// ladder plays with the keyboard alone.
type FocusTarget = 'field' | 'choice' | 'next';

// When the ladder on the board showed, and how long it took once it ended
type Clock = { startedAt: number; time?: number };

const startClock = (): Clock => ({ startedAt: Date.now() });

type LadderBoardProps = {
  map: LadderMap;
  readings: AcceptedReadings;
};

// One ladder at a time, from its start to its target, then the next. Made
// only in the browser, once the readings have loaded, so that each visit gets
// its own ladder and the page's HTML holds none.
export const LadderBoard = ({ map, readings }: LadderBoardProps) => {
  // Kept only while the reader stays
  const [difficulty, setDifficulty] = useState<Difficulty>(3);
  const [ladder, setLadder] = useState(() =>
    pickLadder(map, difficulty, Math.random),
  );
  const [clock, setClock] = useState(startClock);
  const [typed, setTyped] = useState('');
  // Why the last character was not a step, or the readings to pick from
  const [judgement, setJudgement] = useState<Exclude<
    Judgement,
    { result: 'step' }
  > | null>(null);
  // What a screen reader hears of the last move. Nothing as the page opens,
  // and nothing once the reader types again, so that the same refusal twice
  // is heard twice.
  const [announcement, setAnnouncement] = useState('');
  const messageId = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const choiceRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // Not as the page opens: only a move the reader made takes the focus
  const requestFocus = useFocusRequest<FocusTarget>(null, (target) => {
    const targets = { field: fieldRef, choice: choiceRef, next: nextRef };
    targets[target].current?.focus();
  });

  // A ladder under way keeps its length: the choice is for the next
  const choose = (chosen: Difficulty) => {
    setDifficulty(chosen);
    if (!ladder) {
      setLadder(pickLadder(map, chosen, Math.random));
      setClock(startClock());
    }
  };
  const picker = <DifficultyPicker difficulty={difficulty} onChange={choose} />;

  if (!ladder) {
    return (
      <div className="flex flex-col gap-4">
        {picker}
        <Card className="mx-auto max-w-md items-center px-6 text-center">
          <Typography>搵唔到字梯，遲啲再試下。</Typography>
        </Card>
      </div>
    );
  }

  const { start, target, par, steps, hint, state } = ladder;
  const last = steps.at(-1) ?? start;
  const result = getResult(ladder, map); // Once it is over

  // Ends a ladder, done or given up: stops the clock, and says how it ended
  const end = (after: Ladder) => {
    const time = Date.now() - clock.startedAt;
    setClock({ ...clock, time });
    const result = getResult(after, map);
    return result ? announceEnd(after, result, time) : '';
  };

  const take = (step: Step) => {
    const after = takeStep(ladder, step);
    const isDone = after.state === 'done';
    setLadder(after);
    setTyped('');
    setJudgement(null);
    // The reader's step, and the target if the game added it
    const added = after.steps.slice(ladder.steps.length);
    setAnnouncement(
      added.map(announceStep).join('') + (isDone ? end(after) : ''),
    );
    requestFocus(isDone ? 'next' : 'field');
  };

  const add = () => {
    const judged = judgeStep(ladder, readings, typed);
    if (judged.result === 'step') {
      take(judged.step);
      return;
    }
    setJudgement(judged);
    if (judged.result === 'choice') {
      setAnnouncement(announceChoice(judged.steps));
      requestFocus('choice');
    } else {
      setAnnouncement(explainRefusal(judged, last.syllable));
      requestFocus('field');
    }
  };

  const undo = () => {
    setLadder(undoStep(ladder));
    setJudgement(null);
    const taken = steps.at(-1);
    setAnnouncement(taken ? announceUndo(taken) : '');
    // 撤回 keeps the focus until there is nothing left to take back
    if (steps.length === 1) {
      requestFocus('field');
    }
  };

  // To a rung above the last, which keeps the steps after it as a path
  const goBack = (length: number) => {
    const after = goBackTo(ladder, length);
    setLadder(after);
    setJudgement(null);
    setAnnouncement(announceGoBack(after.steps.at(-1) ?? start));
    requestFocus('field');
  };

  // To the end of a path tried, which keeps the one it leaves
  const follow = (path: Step[]) => {
    const after = followPath(ladder, path);
    setLadder(after);
    setJudgement(null);
    setAnnouncement(announceBranch(after.steps.at(-1) ?? start));
    requestFocus('field');
  };

  // While climbing, a rung above the last goes back to it, and each shows the
  // paths tried from it
  const isClimbing = state === 'climbing';
  const rungProps = (length: number) =>
    isClimbing
      ? {
          onGoBack: length < steps.length ? () => goBack(length) : undefined,
          children: (
            <LadderBranches ladder={ladder} length={length} onFollow={follow} />
          ),
        }
      : {};

  const hintAt = () => {
    const after = showHint(ladder, map);
    setLadder(after);
    setAnnouncement(after.hint ? describeHint(after.hint) : '');
  };

  const answer = () => {
    const after = giveUp(ladder);
    setLadder(after);
    setTyped('');
    setJudgement(null);
    setAnnouncement(end(after));
    requestFocus('next');
  };

  const next = () => {
    // Not the ladder just played, unless no other is that long
    const isOther = (from: Rung, to: Rung) =>
      from.syllable !== start.syllable || to.syllable !== target.syllable;
    const after =
      pickLadder(map, difficulty, Math.random, isOther) ??
      pickLadder(map, difficulty, Math.random);
    setLadder(after);
    setClock(startClock());
    setTyped('');
    setJudgement(null);
    setAnnouncement(after ? announceLadder(after) : '');
    requestFocus('field');
  };

  const refusal =
    judgement && judgement.result !== 'choice'
      ? explainRefusal(judgement, last.syllable)
      : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2">
        {picker}
        {difficulty !== par && (
          <Typography variant="muted">
            下一條開始改做 {difficulty} 步
          </Typography>
        )}
      </div>
      {/* Positioned for the confetti, and its parts too, to show above it */}
      <Card className="relative mx-auto w-full max-w-md gap-5 px-4 md:px-6">
        {/* First, so that the positioned parts after it show above it */}
        {state === 'done' && <Confetti />}
        {state === 'climbing' && (
          <LadderClock key={clock.startedAt} startedAt={clock.startedAt} />
        )}
        <ol aria-label="字梯" className="relative flex flex-col gap-2">
          <RungRow {...start} detail="起點" {...rungProps(0)} />
          {steps.map((step, index) => (
            <RungRow
              // A new step slides in, even where one was taken back
              key={`${index}:${step.syllable}`}
              {...step}
              detail={describeChange(step.change)}
              {...rungProps(index + 1)}
              className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-300"
            />
          ))}
          {state === 'climbing' && (
            <li
              aria-hidden
              className="border-border text-muted-foreground rounded-2xl border border-dashed px-4 py-3 text-center text-sm"
            >
              下一步
            </li>
          )}
          {/* Once done, the target is the last step */}
          {state !== 'done' && (
            <RungRow {...target} detail={`終點・最少 ${par} 步`} />
          )}
        </ol>

        {state === 'climbing' ? (
          <div className="relative flex flex-col gap-3">
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                add();
              }}
            >
              <CharacterField
                ref={fieldRef}
                value={typed}
                onChange={(event) => {
                  setTyped(event.target.value);
                  setJudgement(null);
                  setAnnouncement('');
                }}
                aria-invalid={refusal ? true : undefined}
                // Shakes again for a refusal once the reader has typed again
                className={refusal ? 'motion-safe:animate-shake' : undefined}
                aria-describedby={messageId}
              />
              <Button type="submit" size="lg" className="h-10">
                加入
              </Button>
            </form>
            <Typography
              variant="muted"
              id={messageId}
              className="text-destructive min-h-5 text-center"
            >
              {refusal}
            </Typography>
            {judgement?.result === 'choice' && (
              <div
                role="group"
                aria-labelledby={`${messageId}-choice`}
                className="flex flex-col items-center gap-2"
              >
                <Typography id={`${messageId}-choice`}>
                  你諗緊邊個音？
                </Typography>
                <div className="flex flex-wrap justify-center gap-2">
                  {judgement.steps.map((step, index) => (
                    <Button
                      key={step.syllable}
                      ref={index === 0 ? choiceRef : undefined}
                      variant="outline"
                      onClick={() => take(step)}
                    >
                      {step.syllable}（{describeChange(step.change)}）
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {hint && (
              <Typography className="text-center">
                {describeHint(hint)}
              </Typography>
            )}
            <div className="flex justify-center gap-1">
              <Button
                variant="ghost"
                onClick={undo}
                disabled={steps.length === 0}
              >
                撤回
              </Button>
              <Button variant="ghost" onClick={hintAt}>
                提示
              </Button>
              <Button variant="ghost" onClick={answer}>
                睇答案
              </Button>
            </div>
          </div>
        ) : (
          result && (
            <LadderEnd
              ladder={ladder}
              result={result}
              time={clock.time ?? 0}
              onNext={next}
              nextRef={nextRef}
            />
          )
        )}
        <Status>{announcement}</Status>
      </Card>
      {/* Only in pnpm dev: the build leaves it out */}
      {process.env.NODE_ENV === 'development' && state === 'climbing' && (
        <LadderRouteLine route={getRoute(ladder, map)} />
      )}
    </div>
  );
};
