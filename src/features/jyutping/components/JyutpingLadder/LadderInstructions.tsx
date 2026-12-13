import { useId, useState } from 'react';
import { IconHelpCircle, IconX } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Typography } from '@/components/ui/Typography';
import { useHasSeen } from '@/features/jyutping/hooks/useHasSeen';
import type { Rung } from '@/features/jyutping/lib/ladderMap';
import { partNames } from '@/features/jyutping/lib/ladderMessages';
import { createSeenDialog } from '@/features/jyutping/lib/seenDialog';
import type { Part } from '@/features/jyutping/lib/syllableParts';
import { cn } from '@/lib/utils';
import { LadderDemo } from './LadderDemo';
import {
  findDifferentParts,
  partClassNames,
  SyllableParts,
} from './SyllableParts';

const instructions = createSeenDialog('jyutping-ladder:instructions-seen');

type Example = {
  part: Part | null; // The part it changes, or none for one too far
  from: Rung;
  to: Rung;
  note?: string;
};

// What counts as a step, and what does not. Every example is checked against
// the rules, so a wrong one fails the tests.
export const EXAMPLES: Example[] = [
  {
    part: 'initial',
    from: { character: '貓', syllable: 'maau1' },
    to: { character: '膠', syllable: 'gaau1' },
  },
  {
    part: 'final',
    from: { character: '搞', syllable: 'gaau2' },
    to: { character: '狗', syllable: 'gau2' },
  },
  {
    part: 'tone',
    from: { character: '膠', syllable: 'gaau1' },
    to: { character: '搞', syllable: 'gaau2' },
  },
  {
    part: 'initial',
    from: { character: '鴉', syllable: 'aa1' },
    to: { character: '蝦', syllable: 'haa1' },
    note: '冇聲母都計',
  },
  {
    part: null,
    from: { character: '貓', syllable: 'maau1' },
    to: { character: '搞', syllable: 'gaau2' },
    note: '差咗兩樣',
  },
];

// 玩法: the rule, a whole ladder played, then what counts as a step. The demo
// comes before the examples, as a new player may close what starts with a lot
// to read. It leaves out going back, the timer and the hints, as the board
// shows them. It opens by itself on a first visit, and the 點樣玩 button opens
// it again.
export const LadderInstructions = () => {
  const hasSeen = useHasSeen(instructions);
  // Until the reader opens or closes them. Once closed they stay so, even where
  // the browser could not keep that they were seen.
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  const examplesId = useId();

  // Closed any way, they count as seen
  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      instructions.markSeen();
    }
  };

  return (
    <Dialog open={isOpen ?? !hasSeen} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <IconHelpCircle data-icon="inline-start" aria-hidden />
        點樣玩
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-1.5rem)] flex-col text-left">
        <DialogHeader className="gap-2 pe-14 pb-4">
          <DialogTitle className="text-lg">玩法</DialogTitle>
          <DialogDescription>
            由起點行到終點。每一步打一個中文字，佢嘅粵拼同上一個字只可以差一樣：聲母、韻母或者聲調。
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-6 overflow-y-auto px-6 pb-2">
          <LadderDemo />
          <div className="flex flex-col gap-2">
            <Typography variant="label" as="h3" id={examplesId}>
              例子
            </Typography>
            <ul aria-labelledby={examplesId} className="flex flex-col gap-2.5">
              {EXAMPLES.map((example) => (
                <ExampleRow
                  key={`${example.from.syllable}:${example.to.syllable}`}
                  {...example}
                />
              ))}
            </ul>
          </div>
        </div>
        <DialogFooter className="pt-4">
          <DialogClose
            render={<Button size="lg" className="w-full sm:w-auto" />}
          >
            開始玩
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// One example: the part it changes, the two characters, with what differs
// marked, and a note
const ExampleRow = ({ part, from, to, note }: Example) => {
  const marked = findDifferentParts(from.syllable, to.syllable);
  return (
    <li className="flex items-center gap-3">
      <span
        className={cn(
          'flex w-12 shrink-0 items-center justify-center gap-0.5 rounded-full py-0.5 text-xs font-medium',
          part ? partClassNames[part] : 'bg-destructive/10 text-destructive',
        )}
      >
        {!part && <IconX aria-hidden className="size-3" />}
        {part ? partNames[part] : '唔得'}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <ExampleRung {...from} marked={marked} />
        <span className="text-muted-foreground">→</span>
        <ExampleRung {...to} marked={marked} />
        {note && <Typography variant="caption">{note}</Typography>}
      </span>
    </li>
  );
};

const ExampleRung = ({
  character,
  syllable,
  marked,
}: Rung & { marked: Part[] }) => (
  <span className="whitespace-nowrap">
    <span className="text-lg">{character}</span>{' '}
    <SyllableParts syllable={syllable} marked={marked} />
  </span>
);
