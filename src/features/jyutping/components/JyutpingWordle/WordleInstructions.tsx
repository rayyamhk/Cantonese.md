import { useState } from 'react';
import { IconArrowRight, IconHelpCircle } from '@tabler/icons-react';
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
import { useFirstVisitDialog } from '@/features/jyutping/hooks/useFirstVisitDialog';
import {
  evaluateGuess,
  type TileStatus,
  TONE_GROUP_LABELS,
} from '@/features/jyutping/lib/jyutpingWordle';
import { getDigraphPositions } from '@/features/jyutping/lib/wordleCues';
import { cn } from '@/lib/utils';

const SEEN_KEY = 'jyutping-wordle:instructions-seen';

const statusClasses: Record<TileStatus, string> = {
  correct:
    'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-700 dark:bg-emerald-700',
  present:
    'border-amber-500 bg-amber-500 text-white dark:border-amber-600 dark:bg-amber-600',
  absent:
    'border-zinc-500 bg-zinc-500 text-white dark:border-zinc-700 dark:bg-zinc-700',
};

// Step 1 example: guessing "saan2" when target is "caan1"
const EXAMPLE_TILES = evaluateGuess('saan2', 'caan1');
const EXAMPLE_DIGRAPHS = getDigraphPositions('saan');

const PRACTICE_TARGET = 'caan1';
const PRACTICE_OPTIONS = [
  { tone: '1', character: '餐' },
  { tone: '2', character: '產' },
  { tone: '4', character: '殘' },
] as const;

const PRACTICE_FEEDBACK: Record<string, string> = {
  '1': '估中咗！餐 caan1 — 字母同聲調全啱，可以開始今日挑戰喇。',
  '2': '第 2 聲係黃色（陰調 1–3），代表目標都係陰調！再試下揀第 1 聲。',
  '4': '第 4 聲係灰色（陽調 4–6），代表目標唔係陽調，係陰調（1–3）！',
};

export const WordleInstructions = () => {
  const { open, onOpenChange } = useFirstVisitDialog(SEEN_KEY);
  const [step, setStep] = useState<1 | 2>(1);
  const [triedTone, setTriedTone] = useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setStep(1);
      setTriedTone(null);
    }
    onOpenChange(nextOpen);
  };

  const practiceTiles = triedTone
    ? evaluateGuess(`caan${triedTone}`, PRACTICE_TARGET)
    : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <IconHelpCircle data-icon="inline-start" aria-hidden />
        點樣玩
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-1.5rem)] flex-col text-left">
        <DialogHeader className="gap-2 pe-14 pb-3">
          <DialogTitle className="text-lg">
            {step === 1 ? '玩法（1 / 2）' : '試玩一題（2 / 2）'}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? '每日一隻中文字，用六次機會估出佢嘅完整粵拼（字母＋最後一格聲調 1–6）。每次估都要對應到真實中文字。'
              : '假設今日目標係「餐 caan1」，你已經打咗 caan，試下揀下面嘅聲調睇下點提示：'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 overflow-y-auto px-6 pb-2">
          {step === 1 ? (
            <>
              <div className="bg-muted/40 flex flex-col items-center gap-3 rounded-2xl p-4">
                <div className="flex items-center gap-1.5">
                  {EXAMPLE_TILES.map((tile, index) => {
                    const digraph = tile.isTone
                      ? undefined
                      : EXAMPLE_DIGRAPHS[index];
                    return (
                      <div
                        key={index}
                        className={cn(
                          'relative flex size-10 items-center justify-center rounded-lg border-2 font-mono text-base font-bold',
                          statusClasses[tile.status],
                        )}
                      >
                        <span>{tile.char}</span>
                        {digraph && (
                          <span
                            aria-hidden
                            className={cn(
                              'absolute bottom-1 h-0.5 bg-white/65',
                              digraph === 'start'
                                ? 'right-[-4px] left-1.5 rounded-l-full'
                                : 'right-1.5 left-[-4px] rounded-r-full',
                            )}
                          />
                        )}
                        {tile.isTone && tile.toneGroup && (
                          <span
                            aria-hidden
                            className="absolute right-0.5 bottom-0.5 font-sans text-[8px] leading-none text-white/85"
                          >
                            {TONE_GROUP_LABELS[tile.toneGroup]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <Typography variant="caption" className="text-muted-foreground">
                  例子：估 <span className="font-mono">saan2</span>
                  （散），目標係 <span className="font-mono">caan1</span>（餐）
                </Typography>
              </div>

              <ul className="flex flex-col gap-2 text-sm">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1 inline-block size-3 shrink-0 rounded-xs bg-emerald-600" />
                  <span>
                    <strong>綠色</strong>：字母或者聲調完全啱位。
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1 inline-block size-3 shrink-0 rounded-xs bg-amber-500" />
                  <span>
                    <strong>黃色</strong>：字母喺入面但錯位；放喺聲調格代表
                    <strong>同組聲調</strong>（陰調 1–3 詩史試 ／ 陽調 4–6
                    時市事）。
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1 inline-block size-3 shrink-0 rounded-xs bg-zinc-500" />
                  <span>
                    <strong>灰色</strong>
                    ：字母唔喺入面；放喺聲調格代表屬於另一組聲調。
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="bg-foreground/50 mt-2.5 inline-block h-0.5 w-3 shrink-0 rounded-full" />
                  <span>
                    <strong>底線</strong>：標示雙字母音組（好似{' '}
                    <span className="font-mono">aa</span>、
                    <span className="font-mono">ng</span>、
                    <span className="font-mono">gw</span>）。
                  </span>
                </li>
              </ul>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="flex items-center gap-1.5">
                {['c', 'a', 'a', 'n', triedTone ?? ''].map((char, index) => {
                  const tile = practiceTiles?.[index];
                  const isTone = index === 4;
                  const digraph = isTone ? undefined : EXAMPLE_DIGRAPHS[index];
                  return (
                    <div
                      key={index}
                      className={cn(
                        'relative flex size-11 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold transition-colors',
                        tile
                          ? statusClasses[tile.status]
                          : isTone
                            ? 'border-border bg-muted/40 border-dashed'
                            : 'border-foreground/50 bg-background',
                      )}
                    >
                      <span>{char || (isTone ? '調' : '')}</span>
                      {digraph && (
                        <span
                          aria-hidden
                          className={cn(
                            'absolute bottom-1 h-0.5',
                            tile ? 'bg-white/65' : 'bg-foreground/35',
                            digraph === 'start'
                              ? 'right-[-4px] left-1.5 rounded-l-full'
                              : 'right-1.5 left-[-4px] rounded-r-full',
                          )}
                        />
                      )}
                      {tile?.isTone && tile.toneGroup && (
                        <span
                          aria-hidden
                          className="absolute right-1 bottom-0.5 font-sans text-[9px] leading-none text-white/85"
                        >
                          {TONE_GROUP_LABELS[tile.toneGroup]}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="試玩聲調選項"
                className="flex flex-wrap justify-center gap-2"
              >
                {PRACTICE_OPTIONS.map(({ tone, character }) => (
                  <Button
                    key={tone}
                    type="button"
                    variant={triedTone === tone ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTriedTone(tone)}
                  >
                    <span className="font-mono">{tone}</span> {character}
                  </Button>
                ))}
              </div>

              <div className="min-h-10 text-center">
                {triedTone && (
                  <Typography variant="caption" className="text-foreground">
                    {PRACTICE_FEEDBACK[triedTone]}
                  </Typography>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-row justify-between gap-2 pt-3 sm:justify-end">
          {step === 1 ? (
            <>
              <DialogClose render={<Button variant="ghost" size="sm" />}>
                直接開始
              </DialogClose>
              <Button size="sm" onClick={() => setStep(2)}>
                試玩一題
                <IconArrowRight data-icon="inline-end" aria-hidden />
              </Button>
            </>
          ) : (
            <DialogClose render={<Button size="sm" />}>
              {triedTone === '1' ? '開始今日挑戰' : '直接開始'}
            </DialogClose>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
