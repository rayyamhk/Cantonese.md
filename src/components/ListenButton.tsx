import { useEffect, type ComponentProps } from 'react';
import { IconPlayerPause, IconVolume } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { useSyllableAudio, type PlaybackMode } from '@/lib/syllableAudio';
import { cn } from '@/lib/utils';

type ListenButtonProps = ComponentProps<typeof Button> & {
  syllables: string[];
  // character: 100ms pause between syllables, clicking again restarts
  // sentence: faster continuous flow, clicking while playing pauses
  mode?: PlaybackMode;
};

// Plays a list of Jyutping syllables through the page-wide audio player,
// highlighting quietly while its own clip is playing.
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

  // Stop if the syllables to read change (e.g. edited converter text)
  useEffect(() => () => stop(), [stop, syllablesKey]);

  return (
    <Button
      type="button"
      data-playing={isPlaying ? '' : undefined}
      aria-pressed={isSentence ? isPlaying : undefined}
      disabled={disabled || syllables.length === 0}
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
      {isSentence && isPlaying ? <IconPlayerPause /> : <IconVolume />}
      {isSentence && isPlaying && children ? '暫停' : children}
    </Button>
  );
};
