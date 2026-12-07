import { useState, useSyncExternalStore } from 'react';
import { IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/Popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/ToggleGroup';
import { chooseTheme, getThemeChoice, subscribeToTheme } from '@/lib/theme';

const choices = [
  { value: 'light', label: '淺色', Icon: IconSun },
  { value: 'dark', label: '深色', Icon: IconMoon },
  { value: 'system', label: '系統', Icon: IconDeviceDesktop },
] as const;

export const ThemeSwitch = () => {
  const [isOpen, setIsOpen] = useState(false);
  // The build cannot know the reader's choice, so it marks none
  const choice = useSyncExternalStore(
    subscribeToTheme,
    getThemeChoice,
    () => null,
  );

  const onChoose = ([value]: string[]) => {
    // Pressing the current choice again gives none, and leaves it as it is
    const chosen = choices.find((each) => each.value === value);
    if (chosen) {
      chooseTheme(chosen.value);
    }
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            aria-label="切換顏色模式"
          >
            {/* Chosen by the page's colours, so it is right before React starts */}
            <IconSun className="dark:hidden" />
            <IconMoon className="hidden dark:block" />
          </Button>
        }
      />
      <PopoverContent align="end" className="p-2">
        <ToggleGroup
          orientation="vertical"
          spacing={1}
          value={choice ? [choice] : []}
          onValueChange={onChoose}
          aria-label="顏色模式"
        >
          {choices.map(({ value, label, Icon }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="w-full justify-start gap-2"
            >
              <Icon />
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PopoverContent>
    </Popover>
  );
};
