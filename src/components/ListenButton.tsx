import { useEffect, type ComponentProps } from 'react';
import {
  IconPlayerPause,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import {
  isRecorded,
  useSyllableAudio,
  type PlaybackMode,
} from '@/lib/syllableAudio';
import { cn } from '@/lib/utils';

type ListenButtonProps = ComponentProps<typeof Button> & {
  syllables: string[];
  // character: 100ms pause between syllables, clicking again restarts
  // sentence: faster continuous flow, clicking while playing pauses
  mode?: PlaybackMode;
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
  mode = 'character',
  children,
  className,
  disabled,
  onClick,
  ...props
}: ListenButtonProps) => {
  const { play, stop, playing } = useSyllableAudio();
  const isPlaying = playing !== null;
  const isSentence = mode === 'sentence';
  const syllablesKey = syllables.join(' ');
  const missingHint = getMissingHint(syllables);

  // Stop if the syllables to read change (e.g. edited converter text)
  useEffect(() => () => stop(), [stop, syllablesKey]);

  return (
    <Button
      type="button"
      data-playing={isPlaying ? '' : undefined}
      aria-pressed={isSentence ? isPlaying : undefined}
      disabled={disabled || syllables.length === 0 || missingHint !== undefined}
      title={missingHint}
      onClick={(event) => {
        if (isSentence && isPlaying) {
          stop();
        } else {
          play(syllables, 'listen', mode);
        }
        onClick?.(event);
      }}
      className={cn(
        isPlaying &&
          'text-primary bg-primary/10 hover:bg-primary/15 hover:text-primary',
        className,
      )}
      {...props}
    >
      {missingHint ? (
        <IconVolumeOff />
      ) : isSentence && isPlaying ? (
        <IconPlayerPause />
      ) : (
        <IconVolume />
      )}
      {children && missingHint
        ? '未有錄音'
        : isSentence && isPlaying && children
          ? '暫停'
          : children}
    </Button>
  );
};
