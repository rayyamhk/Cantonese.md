import type { MouseEvent } from 'react';
import type {
  AssistKeyStatus,
  AssistKeyStatuses,
} from '@/features/jyutping/lib/assistKeyboard';
import { type ToneExample, TONES } from '@/features/jyutping/lib/syllableParts';
import { cn } from '@/lib/utils';

export type KeyStatusColours = Record<
  AssistKeyStatus,
  { key: string; subtext: string }
>;

export const DEFAULT_KEY_CLASS_NAME =
  'bg-secondary text-secondary-foreground hover:bg-secondary/80';

// Status colours come with the statuses or not at all, so the host's own
// colours are the only ones and a change to them happens in one place
export type KeyStatusProps =
  | { statuses?: undefined; statusColours?: undefined }
  | { statuses: AssistKeyStatuses; statusColours: KeyStatusColours };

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

type JyutpingToneRowProps = KeyStatusProps & {
  onTone: (tone: string) => void;
};

// Dedicated 1–6 tone row with 詩史試時市事 anchors and the 陰/陽 divider,
// shared between Jyutdle's QWERTY keyboard and 粵拼輔助鍵盤.
export const JyutpingToneRow = ({
  statuses,
  statusColours,
  onTone,
}: JyutpingToneRowProps) => {
  const yinTones = TONES.filter(({ group }) => group === 'yin');
  const yangTones = TONES.filter(({ group }) => group === 'yang');

  const renderToneKey = ({ tone, character, group }: ToneExample) => {
    const key = String(tone);
    const status = statuses?.[key];
    const colours = status && statusColours ? statusColours[status] : undefined;
    const groupName = group === 'yin' ? '陰調' : '陽調';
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
          colours ? colours.key : DEFAULT_KEY_CLASS_NAME,
        )}
      >
        <span className="text-sm">{key}</span>
        <span
          className={cn(
            'mt-0.5 text-[10px] font-normal',
            colours ? colours.subtext : 'text-muted-foreground',
          )}
        >
          {character}
        </span>
      </button>
    );
  };

  return (
    <div className="flex w-full items-center gap-0.5 min-[375px]:gap-1 sm:gap-1.5">
      <div className="flex flex-1 gap-0.5 min-[375px]:gap-1 sm:gap-1.5">
        {yinTones.map(renderToneKey)}
      </div>
      <span
        aria-hidden
        className="bg-border mx-0.5 h-7 w-px shrink-0"
        title="陰調（1–3）｜陽調（4–6）"
      />
      <div className="flex flex-1 gap-0.5 min-[375px]:gap-1 sm:gap-1.5">
        {yangTones.map(renderToneKey)}
      </div>
    </div>
  );
};
