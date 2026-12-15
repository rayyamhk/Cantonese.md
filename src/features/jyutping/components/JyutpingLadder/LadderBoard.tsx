import { useId, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { Confetti } from '@/features/games/components/Confetti';
import { useLadderClimb } from '@/features/jyutping/hooks/useLadderClimb';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { getRoute } from '@/features/jyutping/lib/jyutpingLadder';
import type { LadderMap, Rung } from '@/features/jyutping/lib/ladderMap';
import {
  describeChange,
  describeHint,
} from '@/features/jyutping/lib/ladderMessages';
import type {
  DailyClimb,
  FinishedClimb,
} from '@/features/jyutping/lib/ladderSchedule';
import { DevBar } from '../DevBar';
import { CharacterField } from './CharacterField';
import { GiveUpButton } from './GiveUpButton';
import { LadderBranches } from './LadderBranches';
import { LadderClock } from './LadderClock';
import { LadderEnd } from './LadderEnd';
import { RungRow } from './RungRow';

const describeDevRoute = (route: Rung[]) =>
  route.length > 0
    ? `開發模式・最短路線：${route
        .map(({ character, syllable }) => `${character} ${syllable}`)
        .join(' → ')}`
    : '開發模式・由呢度冇常用路線';

type LadderBoardProps = {
  map: LadderMap;
  readings: AcceptedReadings;
  firstClimb: DailyClimb; // Without steps or, from an earlier visit, over
  isFocused: boolean; // Whether the board takes the focus as it shows
  onAnnounce: (announcement: string) => void; // For a screen reader to say
  onOver: (climb: FinishedClimb) => void; // Once done or given up
  onNewDay: () => void; // Advances once Hong Kong midnight passes
  onReplay: () => void; // Development only: clears saved finish and restarts
};

// One ladder, from its start to its target. Another takes a new board.
export const LadderBoard = ({
  map,
  readings,
  firstClimb,
  isFocused,
  onAnnounce,
  onOver,
  onNewDay,
  onReplay,
}: LadderBoardProps) => {
  const messageId = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const choiceRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLParagraphElement>(null);
  const {
    climb,
    result,
    startedAt,
    wasOver,
    typed,
    refusal,
    choice,
    type,
    add,
    take,
    undo,
    goBack,
    follow,
    askHint,
    giveUp,
  } = useLadderClimb({
    map,
    readings,
    firstClimb,
    isFocused,
    onFocus: (target) => {
      const targets = { field: fieldRef, choice: choiceRef, end: endRef };
      targets[target].current?.focus();
    },
    onAnnounce,
    onOver,
  });

  const { ladder, time } = climb;
  const { start, target, par, steps, hint, state } = ladder;
  const isClimbing = state === 'climbing';

  // While climbing, a rung above the last goes back to it, and each shows the
  // paths tried from it
  const rungProps = (length: number) =>
    isClimbing
      ? {
          onGoBack: length < steps.length ? () => goBack(length) : undefined,
          children: (
            <LadderBranches ladder={ladder} length={length} onFollow={follow} />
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
              add();
            }}
          >
            <CharacterField
              ref={fieldRef}
              value={typed}
              onChange={(event) => type(event.target.value)}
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
            <Button variant="ghost" onClick={askHint}>
              提示
            </Button>
            <GiveUpButton onGiveUp={giveUp} />
          </div>
        </div>
      ) : (
        result &&
        time !== undefined && (
          <LadderEnd
            climb={{ ...climb, time }}
            result={result}
            titleRef={endRef}
            onAnnounce={onAnnounce}
            onNewDay={onNewDay}
          />
        )
      )}
      {/* Only in pnpm dev: the build leaves it out */}
      {process.env.NODE_ENV === 'development' && (
        <DevBar
          hint={
            isClimbing ? describeDevRoute(getRoute(ladder, map)) : undefined
          }
          onReplay={onReplay}
        />
      )}
    </Card>
  );
};
