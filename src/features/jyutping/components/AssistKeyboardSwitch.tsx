import { IconKeyboard } from '@tabler/icons-react';
import { Toggle } from '@/components/ui/Toggle';
import type { AssistSwitch } from '@/features/jyutping/hooks/useAssistSwitch';

// The 輔助鍵盤 switch that a host shows above its keyboard, to swap in the
// assist keyboard
export const AssistKeyboardSwitch = ({ isOn, onChange }: AssistSwitch) => (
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
    className="h-7 gap-1.5 px-2.5 text-xs"
  >
    <IconKeyboard className="size-3.5" aria-hidden />
    輔助鍵盤
  </Toggle>
);
