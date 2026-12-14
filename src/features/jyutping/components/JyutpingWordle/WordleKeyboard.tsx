import type { MouseEvent } from 'react';
import { IconBackspace, IconCornerDownLeft } from '@tabler/icons-react';
import {
  type TileStatus,
  TONE_ANCHORS,
  UNUSED_LETTERS,
} from '@/features/jyutping/lib/jyutpingWordle';
import { cn } from '@/lib/utils';
import { wordleStatusColours } from './wordleColours';

type WordleKeyboardProps = {
  statuses: Record<string, TileStatus>;
  onKey: (key: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
};

const ROW_1 = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
const ROW_2 = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'];
const ROW_3 = ['z', 'x', 'c', 'v', 'b', 'n', 'm'];

const defaultKeyClassName =
  'bg-secondary text-secondary-foreground hover:bg-secondary/80';

const statusLabels: Record<TileStatus, string> = {
  correct: '正確',
  present: '存在',
  absent: '唔喺入面',
};

const toneStatusLabels: Record<TileStatus, string> = {
  correct: '聲調正確',
  present: '同組聲調',
  absent: '唔係呢組聲調',
};

// On-screen keyboard for 粵拼Wordle. Keys stay plain <button> elements rather
// than the shared Button component because 10-across QWERTY rows on a 320px
// screen need min-w-0 flex-1 sizing, tight padding, and evaluation-colour fills
// that Button's pill geometry and shrink-0 defaults work against.
export const WordleKeyboard = ({
  statuses,
  onKey,
  onBackspace,
  onSubmit,
}: WordleKeyboardProps) => {
  const yinTones = TONE_ANCHORS.slice(0, 3);
  const yangTones = TONE_ANCHORS.slice(3, 6);

  // Pointer clicks (detail > 0) clear focus after activating the key so a
  // physical Enter right after submits the guess instead of repeating that key.
  // Keyboard Tab + Enter/Space sends detail === 0 and keeps focus on the key.
  const handlePointerSafeClick = (
    event: MouseEvent<HTMLButtonElement>,
    action: () => void,
  ) => {
    if (event.detail > 0) {
      event.currentTarget.blur();
    }
    action();
  };

  const renderToneKey = ({
    tone,
    character,
    group,
  }: (typeof TONE_ANCHORS)[number]) => {
    const status = statuses[tone];
    const groupName = group === 'yin' ? '陰調' : '陽調';
    const label = status
      ? `第 ${tone} 聲（${character}，${groupName}，${toneStatusLabels[status]}）`
      : `第 ${tone} 聲（${character}，${groupName}）`;

    return (
      <button
        key={tone}
        type="button"
        aria-label={label}
        onClick={(event) => handlePointerSafeClick(event, () => onKey(tone))}
        className={cn(
          'focus-visible:ring-ring flex h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1 leading-none font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none',
          status ? wordleStatusColours[status].key : defaultKeyClassName,
        )}
      >
        <span className="text-sm">{tone}</span>
        <span
          className={cn(
            'mt-0.5 text-[10px] font-normal',
            status
              ? wordleStatusColours[status].subtext
              : 'text-muted-foreground',
          )}
        >
          {character}
        </span>
      </button>
    );
  };

  const renderLetterKey = (letter: string) => {
    const isUnused = UNUSED_LETTERS.has(letter);
    const status = statuses[letter];
    const label = isUnused
      ? `${letter}（粵拼唔用）`
      : status
        ? `${letter}（${statusLabels[status]}）`
        : letter;

    return (
      <button
        key={letter}
        type="button"
        disabled={isUnused}
        aria-label={label}
        onClick={(event) => handlePointerSafeClick(event, () => onKey(letter))}
        className={cn(
          'focus-visible:ring-ring flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none',
          isUnused
            ? 'bg-muted/50 text-muted-foreground/40 cursor-not-allowed'
            : status
              ? wordleStatusColours[status].key
              : defaultKeyClassName,
        )}
      >
        {letter}
      </button>
    );
  };

  return (
    <div
      role="group"
      aria-label="粵拼鍵盤"
      className="flex w-full flex-col gap-1.5"
    >
      {/* Dedicated top tone row: 陰 1–3 | 陽 4–6 with 詩史試時市事 anchors */}
      <div className="flex w-full items-center gap-0.5 sm:gap-1.5">
        <div className="flex flex-1 gap-0.5 sm:gap-1.5">
          {yinTones.map(renderToneKey)}
        </div>
        <span
          aria-hidden
          className="bg-border mx-0.5 h-7 w-px shrink-0"
          title="陰調（1–3）｜陽調（4–6）"
        />
        <div className="flex flex-1 gap-0.5 sm:gap-1.5">
          {yangTones.map(renderToneKey)}
        </div>
      </div>

      {/* QWERTY Row 1 */}
      <div className="flex w-full gap-0.5 sm:gap-1.5">
        {ROW_1.map(renderLetterKey)}
      </div>

      {/* QWERTY Row 2 */}
      <div className="flex w-full gap-0.5 px-2 sm:gap-1.5 sm:px-4">
        {ROW_2.map(renderLetterKey)}
      </div>

      {/* QWERTY Row 3 + Enter / Backspace */}
      <div className="flex w-full gap-0.5 sm:gap-1.5">
        <button
          type="button"
          aria-label="提交"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.repeat) {
              event.preventDefault();
            }
          }}
          onClick={(event) => handlePointerSafeClick(event, onSubmit)}
          className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring flex h-11 flex-[1.5] items-center justify-center rounded-lg px-1.5 text-xs font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none"
        >
          <IconCornerDownLeft className="size-4" aria-hidden />
          <span className="sr-only sm:not-sr-only sm:ms-1">提交</span>
        </button>
        {ROW_3.map(renderLetterKey)}
        <button
          type="button"
          aria-label="刪除"
          onClick={(event) => handlePointerSafeClick(event, onBackspace)}
          className={cn(
            'focus-visible:ring-ring flex h-11 flex-[1.5] items-center justify-center rounded-lg px-1.5 text-xs font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none',
            defaultKeyClassName,
          )}
        >
          <IconBackspace className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
};
