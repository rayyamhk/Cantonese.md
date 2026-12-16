import { useCallback, useEffect, useRef, useState } from 'react';
import recordedSyllables from './recordedSyllables.json';

// The sound of each Jyutping syllable: one clip for each, read by 林璃蝶 for
// 粵典 words.hk and hosted at https://cdn.cantonese.md/jyutping/. A clip is
// filed under its syllable, so it always says that syllable, unlike a voice
// reading characters, which may guess.

// The tones recorded for each spelling, written by `pnpm update:recordings`
const recordedTones: Readonly<Record<string, string>> = recordedSyllables;

// Whether a syllable has a clip. Not every chart syllable has one, such as
// bon2, and some outside the syllable dictionary do.
export const isRecorded = (syllable: string): boolean => {
  const [, letters = '', tone = ''] = /^([a-z]+)([1-6])$/.exec(syllable) ?? [];
  return (
    Object.hasOwn(recordedTones, letters) &&
    recordedTones[letters]!.includes(tone)
  );
};

export type PlaybackMode = 'character' | 'sentence';

const MODE_OPTIONS: Record<
  PlaybackMode,
  { pauseMs: number; playbackRate: number }
> = {
  // Between two syllables of a phrase, so that each is heard on its own
  character: { pauseMs: 100, playbackRate: 1 },
  // Faster, continuous flow for whole idioms and converted sentences
  sentence: { pauseMs: 0, playbackRate: 1.25 },
};

export const getSyllableAudioUrl = (syllable: string) =>
  `https://cdn.cantonese.md/jyutping/${syllable}.mp3`;

export type Playback = {
  key: string;
  index: number;
};

type PlayOptions = {
  mode?: PlaybackMode;
  onStep?: (index: number) => void;
  onEnd?: () => void;
};

type ActivePlayback = {
  stop: () => void;
};

// One playback across the whole page, so starting audio anywhere stops
// whatever was already playing elsewhere
let activePlayback: ActivePlayback | null = null;

// Stops whatever syllable audio is playing anywhere on the page
export const stopSyllableAudio = () => {
  activePlayback?.stop();
};

const startPlayback = (
  syllables: string[],
  { mode = 'character', onStep, onEnd }: PlayOptions = {},
): ActivePlayback | null => {
  activePlayback?.stop();

  if (syllables.length === 0) {
    return null;
  }

  const { pauseMs, playbackRate } = MODE_OPTIONS[mode];
  // All of them start loading at once, so that each is ready in its turn
  const clips = syllables.map((syllable) => {
    const clip = new Audio(getSyllableAudioUrl(syllable));
    clip.preload = 'auto';
    clip.playbackRate = playbackRate;
    return clip;
  });
  let playing: HTMLAudioElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isStopped = false;

  const stop = () => {
    if (isStopped) {
      return;
    }
    isStopped = true;
    clearTimeout(timer);
    playing?.pause();
    if (activePlayback === handle) {
      activePlayback = null;
    }
    onEnd?.();
  };

  const handle: ActivePlayback = { stop };
  activePlayback = handle;

  const playFrom = (index: number) => {
    const clip = clips[index];
    if (isStopped || !clip) {
      stop();
      return;
    }
    playing = clip;
    onStep?.(index);
    clip.addEventListener(
      'ended',
      () => {
        playing = undefined;
        if (index + 1 >= clips.length) {
          stop();
          return;
        }
        if (pauseMs === 0) {
          playFrom(index + 1);
        } else {
          timer = setTimeout(() => playFrom(index + 1), pauseMs);
        }
      },
      { once: true },
    );
    clip.addEventListener('error', stop, { once: true });
    // Fails when the clip cannot load, or is paused before it starts
    clip.play().catch(stop);
  };

  playFrom(0);
  return handle;
};

// Plays the syllables of a phrase one after another. Each play stops whatever
// else is playing on the page and starts from its first syllable; a clip that
// does not load ends the phrase quietly.
export const createPhrasePlayer = () => {
  let owned: ActivePlayback | null = null;

  const stop = () => {
    const current = owned;
    owned = null;
    current?.stop();
  };

  const play = (syllables: string[], options?: PlayOptions) => {
    let handle: ActivePlayback | null = null;
    handle = startPlayback(syllables, {
      mode: options?.mode,
      onStep: options?.onStep,
      onEnd: () => {
        if (owned === handle) {
          owned = null;
        }
        options?.onEnd?.();
      },
    });
    owned = handle;
  };

  return { play, stop };
};

// React hook over the page-wide syllable player: tracks which playback key and
// syllable index this component is playing, clears when interrupted by another
// caller, and stops only its own playback on unmount.
export const useSyllableAudio = () => {
  const [playing, setPlaying] = useState<Playback | null>(null);
  const [player] = useState(createPhrasePlayer);
  const activeToken = useRef(0);

  const stop = useCallback(() => {
    activeToken.current += 1;
    player.stop();
    setPlaying(null);
  }, [player]);

  const play = useCallback(
    (syllables: string[], key = '', mode: PlaybackMode = 'character') => {
      const token = ++activeToken.current;
      if (syllables.length === 0) {
        player.stop();
        setPlaying(null);
        return;
      }
      player.play(syllables, {
        mode,
        onStep: (index) => {
          if (activeToken.current === token) {
            setPlaying({ key, index });
          }
        },
        onEnd: () => {
          if (activeToken.current === token) {
            setPlaying(null);
          }
        },
      });
    },
    [player],
  );

  useEffect(
    () => () => {
      activeToken.current += 1;
      player.stop();
    },
    [player],
  );

  return { play, stop, playing };
};
