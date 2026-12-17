import { IconKeyboard } from '@tabler/icons-react';
import { Toggle } from '@/components/ui/Toggle';
import type { AssistSwitch } from '@/features/jyutping/hooks/useAssistSwitch';
import { cn } from '@/lib/utils';

type AssistKeyboardSwitchProps = AssistSwitch & {
  className?: string; // Its look where a host shows it, outlined if left out
};

// The 輔助鍵盤 switch that a host shows where a reader sees it, to swap in
// the assist keyboard
export const AssistKeyboardSwitch = ({
  isOn,
  onChange,
  className,
}: AssistKeyboardSwitchProps) => (
  <Toggle
    variant="outline"
    size="sm"
    pressed={isOn}
    onPressedChange={onChange}
    onClick={(event) => {
      // A tap leaves no focus ring behind, while a key keeps the focus here
      if (event.detail > 0) {
        event.currentTarget.blur();
      }
    }}
    className={cn('h-7 gap-1.5 px-2.5 text-xs', className)}
  >
    <IconKeyboard className="size-3.5" aria-hidden />
    輔助鍵盤
  </Toggle>
);
