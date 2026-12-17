import { IconBackspace, IconCornerDownLeft } from '@tabler/icons-react';
import {
  getJyutdleToneMark,
  jyutdleStatusColours,
} from '@/features/jyutdle/components/jyutdleColours';
import type { TileStatus } from '@/features/jyutdle/lib/jyutdle';
import {
  DEFAULT_KEY_CLASS_NAME,
  handlePointerSafeClick,
  JyutpingToneRow,
} from '@/features/jyutping/components/JyutpingToneRow';
import { cn } from '@/lib/utils';

type JyutdleKeyboardProps = {
  statuses: Record<string, TileStatus>;
  onKey: (key: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
};

const ROW_1 = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
const ROW_2 = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'];
const ROW_3 = ['z', 'x', 'c', 'v', 'b', 'n', 'm'];

const statusLabels: Record<TileStatus, string> = {
  correct: '啱位',
  present: '喺入面但錯位',
  absent: '唔喺入面',
};

// On-screen keyboard for Jyutdle. Keys stay plain <button> elements rather
// than the shared Button component because 10-across QWERTY rows on a 320px
// screen need min-w-0 flex-1 sizing, tight padding, and evaluation-colour fills
// that Button's pill geometry and shrink-0 defaults work against.
export const JyutdleKeyboard = ({
  statuses,
  onKey,
  onBackspace,
  onSubmit,
}: JyutdleKeyboardProps) => {
  const renderLetterKey = (letter: string) => {
    const status = statuses[letter];
    const label = status ? `${letter}（${statusLabels[status]}）` : letter;

    return (
      <button
        key={letter}
        type="button"
        aria-label={label}
        onClick={(event) => handlePointerSafeClick(event, () => onKey(letter))}
        className={cn(
          'focus-visible:ring-ring flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none',
          status ? jyutdleStatusColours[status].key : DEFAULT_KEY_CLASS_NAME,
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
      <JyutpingToneRow toneMark={getJyutdleToneMark(statuses)} onTone={onKey} />

      {/* QWERTY Row 1 */}
      <div className="flex w-full gap-0.5 min-[375px]:gap-1 sm:gap-1.5">
        {ROW_1.map(renderLetterKey)}
      </div>

      {/* QWERTY Row 2 */}
      <div className="flex w-full gap-0.5 px-2 min-[375px]:gap-1 sm:gap-1.5 sm:px-4">
        {ROW_2.map(renderLetterKey)}
      </div>

      {/* QWERTY Row 3 + Enter / Backspace */}
      <div className="flex w-full gap-0.5 min-[375px]:gap-1 sm:gap-1.5">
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
            DEFAULT_KEY_CLASS_NAME,
          )}
        >
          <IconBackspace className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
};
