import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { Typography } from '@/components/ui/Typography';
import type { CharacterSyllable } from '@/features/jyutping/lib/characterSyllable';
import { findChange, type Part } from '@/features/jyutping/lib/syllableParts';
import type { Step } from '@/features/jyutpingLadder/lib/jyutpingLadder';
import {
  characterPrompt,
  describeChange,
} from '@/features/jyutpingLadder/lib/ladderMessages';
import { cn } from '@/lib/utils';
import { SyllableParts } from './SyllableParts';

// The ladder of the demo, the example the README uses too
const start: CharacterSyllable = { character: '貓', syllable: 'maau1' };
const target: CharacterSyllable = { character: '狗', syllable: 'gau2' };

const climb = (rungs: CharacterSyllable[]): Step[] =>
  rungs.map((rung, index) => ({
    ...rung,
    change: findChange((rungs[index - 1] ?? start).syllable, rung.syllable)!,
  }));

// 膠 and 搞 are typed; 搞 is one part from 狗, so the game adds 狗
const steps = climb([
  { character: '膠', syllable: 'gaau1' },
  { character: '搞', syllable: 'gaau2' },
  target,
]);
const typedSteps = steps.length - 1;

type Frame = {
  typed: string; // In the box
  isPressed: boolean; // 加入
  climbed: number; // The steps on the ladder, the target's included once done
  time: number; // How long it shows, in milliseconds
};

const typing = (typed: string, climbed: number): Frame[] => [
  { typed, isPressed: false, climbed, time: 700 },
  { typed, isPressed: true, climbed, time: 250 },
];

// A character at a time: the box waits, the character comes, 加入 is pressed
// and the step joins the ladder. Once done, it waits, then plays again.
const frames: Frame[] = [
  { typed: '', isPressed: false, climbed: 0, time: 1000 },
  ...typing('膠', 0),
  { typed: '', isPressed: false, climbed: 1, time: 1600 },
  ...typing('搞', 1),
  { typed: '', isPressed: false, climbed: 2, time: 900 },
  { typed: '', isPressed: false, climbed: 3, time: 3500 },
];

const reduceMotion = '(prefers-reduced-motion: reduce)';

const subscribeToMotion = (onChange: () => void) => {
  if (typeof matchMedia !== 'function') {
    return () => {};
  }
  const query = matchMedia(reduceMotion);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

const isMotionReduced = () =>
  typeof matchMedia === 'function' && matchMedia(reduceMotion).matches;

// A whole ladder played on a small board, from start to target, marking the
// part each step changes. It only shows: screen readers hear it in words.
// With reduce motion it shows the ladder done, and keeps still.
export const LadderDemo = () => {
  const captionId = useId();
  const isReduced = useSyncExternalStore(
    subscribeToMotion,
    isMotionReduced,
    () => false,
  );
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (isReduced) {
      return;
    }
    const timer = setTimeout(
      () => setIndex((index + 1) % frames.length),
      frames[index]!.time,
    );
    return () => clearTimeout(timer);
  }, [index, isReduced]);

  const { typed, isPressed, climbed } = isReduced
    ? frames.at(-1)!
    : frames[index]!;
  const isDone = climbed > typedSteps;

  return (
    <figure aria-labelledby={captionId} className="flex flex-col gap-2">
      <Typography variant="label" as="figcaption" id={captionId}>
        示範
      </Typography>
      <p className="sr-only">
        由貓 maau1 行到狗 gau2：打膠 gaau1，改聲母；再打搞
        gaau2，改聲調。搞同狗只差韻母，遊戲自動加埋狗，完成。
      </p>
      <div
        aria-hidden
        // A picture of the board: nothing in it reacts to the pointer
        className="bg-muted/30 pointer-events-none flex flex-col gap-3 rounded-3xl p-3 select-none"
      >
        <ol className="flex min-h-63 flex-col gap-1.5">
          <DemoRung {...start} detail="起點" />
          {steps.slice(0, climbed).map((step) => (
            <DemoRung
              key={step.syllable}
              {...step}
              marked={step.change.part}
              detail={describeChange(step.change)}
              className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-300"
            />
          ))}
          {!isDone && (
            <>
              <Typography
                variant="caption"
                as="li"
                className="border-border rounded-2xl border border-dashed px-3 py-2 text-center"
              >
                下一步
              </Typography>
              <DemoRung {...target} detail="終點・最少 3 步" />
            </>
          )}
        </ol>
        <div className="flex h-9 items-center gap-2">
          {isDone ? (
            <Typography
              variant="label"
              className="motion-safe:animate-in motion-safe:fade-in w-full text-center"
            >
              最後一步自動完成！
            </Typography>
          ) : (
            <>
              <span className="border-input bg-background flex h-9 flex-1 items-center justify-center rounded-4xl border text-base">
                {typed && (
                  <span key={typed} className="motion-safe:animate-pop">
                    {typed}
                  </span>
                )}
                <span className="bg-foreground ms-px h-5 w-px motion-safe:animate-pulse" />
                {!typed && (
                  <span className="text-muted-foreground ms-px">
                    {characterPrompt}
                  </span>
                )}
              </span>
              <span
                // Looks like the board's 加入, without its hover and press,
                // and is pressed only by the demo
                className={cn(
                  'bg-primary text-primary-foreground inline-flex h-9 items-center rounded-4xl px-3 text-sm font-medium transition-transform',
                  isPressed && 'scale-90 opacity-80',
                )}
              >
                加入
              </span>
            </>
          )}
        </div>
      </div>
    </figure>
  );
};

type DemoRungProps = CharacterSyllable & {
  detail: string;
  marked?: Part;
  className?: string;
};

// A rung, as the board shows it, but smaller
const DemoRung = ({
  character,
  syllable,
  detail,
  marked,
  className,
}: DemoRungProps) => (
  <li
    className={cn(
      'bg-muted/60 grid grid-cols-[2rem_1fr] items-center gap-3 rounded-2xl px-3 py-1.5 text-left',
      className,
    )}
  >
    <span className="text-2xl leading-none">{character}</span>
    <span className="flex flex-col">
      <SyllableParts syllable={syllable} marked={marked ? [marked] : []} />
      <Typography variant="caption">{detail}</Typography>
    </span>
  </li>
);
