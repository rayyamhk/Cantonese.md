import { useEffect, type ComponentProps } from 'react';
import {
  IconPlayerPause,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { isRecorded, useSyllableAudio, type Pace } from '@/lib/syllableAudio';
import { cn } from '@/lib/utils';

type ListenButtonProps = ComponentProps<typeof Button> & {
  syllables: string[];
  pace?: Pace;
  // What pressing it while it plays does: start again from the first
  // syllable, or stop, showing 暫停 while it plays
  pressAgain?: 'restart' | 'stop';
};

// Why there is nothing to play, when there are syllables but none recorded
const getMissingHint = (syllables: string[]) => {
  if (syllables.length === 0 || syllables.some(isRecorded)) {
    return undefined;
  }
  return syllables.length === 1 ? `未有 ${syllables[0]} 嘅錄音` : '未有錄音';
};

// Plays a list of Jyutping syllables through the page-wide audio player,
// highlighting quietly while its own clip is playing. With none recorded, it
// is disabled and says why.
export const ListenButton = ({
  syllables,
  pace = 'character',
  pressAgain = 'restart',
  children,
  className,
  disabled,
  onClick,
  ...props
}: ListenButtonProps) => {
  const { play, stop, isPlaying } = useSyllableAudio();
  const isPlayingNow = isPlaying();
  const stops = pressAgain === 'stop';
  const syllablesKey = syllables.join(' ');
  const missingHint = getMissingHint(syllables);

  // Stop if the syllables to read change (e.g. edited converter text)
  useEffect(() => () => stop(), [stop, syllablesKey]);

  return (
    <Button
      type="button"
      data-playing={isPlayingNow ? '' : undefined}
      aria-pressed={stops ? isPlayingNow : undefined}
      disabled={disabled || syllables.length === 0 || missingHint !== undefined}
      title={missingHint}
      onClick={(event) => {
        if (stops && isPlayingNow) {
          stop();
        } else {
          play(syllables, { pace });
        }
        onClick?.(event);
      }}
      className={cn(
        isPlayingNow &&
          'text-primary bg-primary/10 hover:bg-primary/15 hover:text-primary',
        className,
      )}
      {...props}
    >
      {missingHint ? (
        <IconVolumeOff />
      ) : stops && isPlayingNow ? (
        <IconPlayerPause />
      ) : (
        <IconVolume />
      )}
      {children && missingHint
        ? '未有錄音'
        : stops && isPlayingNow && children
          ? '暫停'
          : children}
    </Button>
  );
};
