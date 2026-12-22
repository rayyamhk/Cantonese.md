import { useId, useImperativeHandle, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import type { DailyGameBoardProps } from '@/features/games/components/DailyGame';
import {
  getLastRung,
  getResult,
} from '@/features/jyutpingLadder/lib/jyutpingLadder';
import type {
  ClimbAction,
  ClimbBoard,
  ClimbFocusTarget,
} from '@/features/jyutpingLadder/lib/ladderClimb';
import {
  describeChange,
  describeHint,
  explainRefusal,
} from '@/features/jyutpingLadder/lib/ladderMessages';
import { CharacterField } from './CharacterField';
import { GiveUpButton } from './GiveUpButton';
import { LadderBranches } from './LadderBranches';
import { LadderClock } from './LadderClock';
import { LadderEnd } from './LadderEnd';
import type { LadderData } from './ladderGame';
import { RungRow } from './RungRow';

// One ladder, from its start to its target
export const LadderBoard = ({
  board: { climb, typed, judgement },
  prepared: { map },
  act,
  focusRef,
  wasOver,
  startedAt,
  end,
  devBar,
}: DailyGameBoardProps<
  LadderData,
  ClimbBoard,
  ClimbAction,
  ClimbFocusTarget
>) => {
  const messageId = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const choiceRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLParagraphElement>(null);
  useImperativeHandle(focusRef, () => {
    const targets = { field: fieldRef, choice: choiceRef, end: endRef };
    return (target) => targets[target].current;
  }, []);

  const { ladder, time } = climb;
  const result = getResult(ladder, map); // Once it is over
  const choice = judgement?.result === 'choice' ? judgement.steps : null;
  const refusal =
    judgement && judgement.result !== 'choice'
      ? explainRefusal(judgement, getLastRung(ladder).syllable)
      : null;
  const { start, target, par, steps, hint, state } = ladder;
  const isClimbing = state === 'climbing';

  // While climbing, a rung above the last goes back to it, and each shows the
  // paths tried from it
  const rungProps = (length: number) =>
    isClimbing
      ? {
          onGoBack:
            length < steps.length
              ? () => act({ type: 'goBack', length })
              : undefined,
          children: (
            <LadderBranches
              ladder={ladder}
              length={length}
              onFollow={(path) => act({ type: 'follow', path })}
            />
          ),
        }
      : {};

  return (
    <Card className="relative mx-auto w-full max-w-md gap-5 px-4 md:px-6">
      {/* Only as the reader gets there, not on a later visit. First, so
            that the positioned parts after it show above it. */}
      {state === 'done' && !wasOver && <Confetti />}
      {isClimbing && <LadderClock startedAt={startedAt} />}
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
        {isClimbing && (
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

      {isClimbing ? (
        <div className="relative flex flex-col gap-3">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              act({ type: 'add' });
            }}
          >
            <CharacterField
              ref={fieldRef}
              value={typed}
              onChange={(event) =>
                act({ type: 'type', text: event.target.value })
              }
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
          {choice && (
            <div
              role="group"
              aria-labelledby={`${messageId}-choice`}
              className="flex flex-col items-center gap-2"
            >
              <Typography id={`${messageId}-choice`}>你諗緊邊個音？</Typography>
              <div className="flex flex-wrap justify-center gap-2">
                {choice.map((step, index) => (
                  <Button
                    key={step.syllable}
                    ref={index === 0 ? choiceRef : undefined}
                    variant="outline"
                    onClick={() => act({ type: 'take', step })}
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
              onClick={() => act({ type: 'undo' })}
              disabled={steps.length === 0}
            >
              撤回
            </Button>
            <Button variant="ghost" onClick={() => act({ type: 'hint' })}>
              提示
            </Button>
            <GiveUpButton onGiveUp={() => act({ type: 'giveUp' })} />
          </div>
        </div>
      ) : (
        result &&
        time !== undefined && (
          <LadderEnd
            climb={{ ...climb, time }}
            result={result}
            titleRef={endRef}
          >
            {end}
          </LadderEnd>
        )
      )}
      {devBar}
    </Card>
  );
};
