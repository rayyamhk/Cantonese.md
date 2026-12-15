import type { MouseEvent } from 'react';
import type {
  AssistKeyStatus,
  AssistKeyStatuses,
} from '@/features/jyutping/lib/assistKeyboard';
import { TONES } from '@/features/jyutping/lib/jyutpingChart';
import { cn } from '@/lib/utils';

export type KeyStatusColours = Record<
  AssistKeyStatus,
  { key: string; subtext: string }
>;

export const DEFAULT_KEY_CLASS_NAME =
  'bg-secondary text-secondary-foreground hover:bg-secondary/80';

// WCAG AA (≥ 4.5:1) key fills for correct, present, and absent statuses
export const DEFAULT_KEY_STATUS_COLOURS: KeyStatusColours = {
  correct: {
    key: 'bg-emerald-700 text-white hover:bg-emerald-800',
    subtext: 'text-white',
  },
  present: {
    key: 'bg-amber-400 text-zinc-950 hover:bg-amber-300',
    subtext: 'text-zinc-950',
  },
  absent: {
    key: 'bg-zinc-600 text-white hover:bg-zinc-700 dark:bg-zinc-700 dark:hover:bg-zinc-600',
    subtext: 'text-white',
  },
};

const toneStatusLabels: Record<AssistKeyStatus, string> = {
  correct: '聲調正確',
  present: '同組聲調',
  absent: '唔係呢組聲調',
};

// Pointer clicks (detail > 0) clear focus after activating a key so a physical
// Enter right after submits instead of repeating that key. Keyboard Tab +
// Enter/Space sends detail === 0 and keeps focus on the key.
export const handlePointerSafeClick = (
  event: MouseEvent<HTMLButtonElement>,
  action: () => void,
) => {
  if (event.detail > 0) {
    event.currentTarget.blur();
  }
  action();
};

type JyutpingToneRowProps = {
  statuses?: AssistKeyStatuses;
  statusColours?: KeyStatusColours;
  onTone: (tone: string) => void;
};

// Dedicated 1–6 tone row with 詩史試時市事 anchors and the 陰/陽 divider,
// shared between Jyutdle's QWERTY keyboard and 粵拼輔助鍵盤.
export const JyutpingToneRow = ({
  statuses,
  statusColours = DEFAULT_KEY_STATUS_COLOURS,
  onTone,
}: JyutpingToneRowProps) => {
  const yinTones = TONES.slice(0, 3);
  const yangTones = TONES.slice(3, 6);

  const renderToneKey = ({ tone, character }: (typeof TONES)[number]) => {
    const key = String(tone);
    const status = statuses?.[key];
    const groupName = tone <= 3 ? '陰調' : '陽調';
    const label = status
      ? `第 ${key} 聲（${character}，${groupName}，${toneStatusLabels[status]}）`
      : `第 ${key} 聲（${character}，${groupName}）`;

    return (
      <button
        key={key}
        type="button"
        aria-label={label}
        onClick={(event) => handlePointerSafeClick(event, () => onTone(key))}
        className={cn(
          'focus-visible:ring-ring flex h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1 leading-none font-semibold transition-colors select-none focus-visible:ring-2 focus-visible:outline-none',
          status ? statusColours[status].key : DEFAULT_KEY_CLASS_NAME,
        )}
      >
        <span className="text-sm">{key}</span>
        <span
          className={cn(
            'mt-0.5 text-[10px] font-normal',
            status ? statusColours[status].subtext : 'text-muted-foreground',
          )}
        >
          {character}
        </span>
      </button>
    );
  };

  return (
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
  );
};
