import { IconLanguage, IconLoader2 } from '@tabler/icons-react';
import { Toggle } from '@/components/ui/Toggle';
import { Typography } from '@/components/ui/Typography';
import type { JyutpingReadingsState } from '@/features/idioms/hooks/useJyutpingReadings';

export const JyutpingToggle = ({
  jyutping,
}: {
  jyutping: JyutpingReadingsState;
}) => (
  <Toggle
    variant="outline"
    className="gap-1.5 px-3"
    pressed={jyutping.isPressed}
    onPressedChange={jyutping.setPressed}
    aria-busy={jyutping.isLoading}
  >
    {jyutping.isLoading ? (
      <IconLoader2 className="size-4 animate-spin" />
    ) : (
      <IconLanguage className="size-4" />
    )}
    顯示粵拼
  </Toggle>
);

export const JyutpingNote = () => (
  <Typography variant="muted">粵拼由程式自動標註，或有錯漏</Typography>
);

export const JyutpingFailure = () => (
  <Typography variant="muted" role="alert" className="text-destructive">
    載入粵拼失敗，請再試
  </Typography>
);
