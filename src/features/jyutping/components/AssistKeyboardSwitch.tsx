import { IconKeyboard } from '@tabler/icons-react';
import { Toggle } from '@/components/ui/Toggle';

type AssistKeyboardSwitchProps = {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
};

// The 輔助鍵盤 switch that a host shows above its keyboard, to swap in the
// assist keyboard
export const AssistKeyboardSwitch = ({
  isOn,
  onChange,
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
    className="h-7 gap-1.5 px-2.5 text-xs"
  >
    <IconKeyboard className="size-3.5" aria-hidden />
    輔助鍵盤
  </Toggle>
);
