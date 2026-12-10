import { useSyncExternalStore } from 'react';
import { IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectPrimitiveTrigger,
} from '@/components/ui/Select';
import {
  chooseTheme,
  getThemeChoice,
  subscribeToTheme,
  type ThemeChoice,
} from '@/features/theme/lib/theme';

const choices = [
  { value: 'light', label: '淺色', Icon: IconSun },
  { value: 'dark', label: '深色', Icon: IconMoon },
  { value: 'system', label: '系統', Icon: IconDeviceDesktop },
] as const;

export const ThemeSwitch = () => {
  // The build cannot know the reader's choice, so it marks none
  const choice = useSyncExternalStore(
    subscribeToTheme,
    getThemeChoice,
    () => null,
  );

  const onChoose = (chosen: ThemeChoice | null) => {
    if (chosen) {
      chooseTheme(chosen);
    }
  };

  return (
    <Select value={choice} onValueChange={onChoose}>
      <SelectPrimitiveTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            aria-label="切換顏色模式"
          />
        }
      >
        {/* Chosen by the page's colours, so it is right before React starts */}
        <IconSun className="dark:hidden" />
        <IconMoon className="hidden dark:block" />
      </SelectPrimitiveTrigger>
      <SelectContent align="end" alignItemWithTrigger={false}>
        {choices.map(({ value, label, Icon }) => (
          <SelectItem key={value} value={value}>
            <Icon />
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
