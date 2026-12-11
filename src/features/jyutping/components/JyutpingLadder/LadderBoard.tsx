import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  type Difficulty,
  giveUp,
  type Judgement,
  judgeStep,
  type LadderMap,
  pickLadder,
  showHint,
  type Step,
  takeStep,
  undoStep,
} from '@/features/jyutping/lib/jyutpingLadder';
import {
  describeChange,
  describeHint,
  explainRefusal,
} from '@/features/jyutping/lib/ladderMessages';
import { CharacterField } from './CharacterField';
import { LadderEnd } from './LadderEnd';
import { RungRow } from './RungRow';

const DIFFICULTY: Difficulty = 3;

type LadderBoardProps = {
  map: LadderMap;
  readings: AcceptedReadings;
};

// One ladder at a time, from its start to its target, then the next. Made
// only in the browser, once the readings have loaded, so that each visit gets
// its own ladder and the page's HTML holds none.
export const LadderBoard = ({ map, readings }: LadderBoardProps) => {
  const [ladder, setLadder] = useState(() =>
    pickLadder(map, DIFFICULTY, Math.random),
  );
  const [typed, setTyped] = useState('');
  // Why the last character was not a step, or the readings to pick from
  const [judgement, setJudgement] = useState<Exclude<
    Judgement,
    { result: 'step' }
  > | null>(null);
  const messageId = useId();

  if (!ladder) {
    return (
      <Card className="mx-auto max-w-md items-center px-6 text-center">
        <Typography>搵唔到字梯，遲啲再試下。</Typography>
      </Card>
    );
  }

  const { start, target, par, steps, hint, state } = ladder;
  const last = steps.at(-1) ?? start;

  const take = (step: Step) => {
    setLadder(takeStep(ladder, step));
    setTyped('');
    setJudgement(null);
  };

  const add = () => {
    const judged = judgeStep(ladder, readings, typed);
    if (judged.result === 'step') {
      take(judged.step);
    } else {
      setJudgement(judged);
    }
  };

  const next = () => {
    setLadder(pickLadder(map, DIFFICULTY, Math.random, ladder));
    setTyped('');
    setJudgement(null);
  };

  const refusal =
    judgement && judgement.result !== 'choice'
      ? explainRefusal(judgement, last.syllable)
      : null;

  return (
    <Card className="mx-auto w-full max-w-md gap-5 px-4 md:px-6">
      <ol aria-label="字梯" className="flex flex-col gap-2">
        <RungRow {...start} detail="起點" />
        {steps.map((step, index) => (
          <RungRow key={index} {...step} detail={describeChange(step.change)} />
        ))}
        {state === 'climbing' && (
          <li
            aria-hidden
            className="border-border text-muted-foreground rounded-2xl border border-dashed px-4 py-3 text-center text-sm"
          >
            下一步
          </li>
        )}
        {/* Once done, the last step reads the target's syllable */}
        {state !== 'done' && (
          <RungRow {...target} detail={`終點・最少 ${par} 步`} />
        )}
      </ol>

      {state === 'climbing' ? (
        <div className="flex flex-col gap-3">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
          >
            <CharacterField
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
                setJudgement(null);
              }}
              aria-invalid={refusal ? true : undefined}
              aria-describedby={messageId}
            />
            <Button type="submit" size="lg" className="h-10">
              加入
            </Button>
          </form>
          <Typography
            variant="muted"
            id={messageId}
            aria-live="polite"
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
              <Typography id={`${messageId}-choice`}>你諗緊邊個音？</Typography>
              <div className="flex flex-wrap justify-center gap-2">
                {judgement.steps.map((step) => (
                  <Button
                    key={step.syllable}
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
              onClick={() => {
                setLadder(undoStep(ladder));
                setJudgement(null);
              }}
              disabled={steps.length === 0}
            >
              撤回
            </Button>
            <Button
              variant="ghost"
              onClick={() => setLadder(showHint(ladder, map))}
            >
              提示
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setLadder(giveUp(ladder));
                setTyped('');
                setJudgement(null);
              }}
            >
              睇答案
            </Button>
          </div>
        </div>
      ) : (
        <LadderEnd ladder={ladder} map={map} onNext={next} />
      )}
    </Card>
  );
};
