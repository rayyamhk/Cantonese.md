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

// In place of a syllable with no recording, about as long as one, so that the
// reader hears that one is missing
const MISSING_PAUSE_MS = 400;

// Where a syllable's clip is, in the order to try: the CDN, or in development
// first the copy in public/assets/jyutping/, which Git ignores, if there is one
export const getSyllableAudioAddresses = (syllable: string) => {
  const cdn = `https://cdn.cantonese.md/jyutping/${syllable}.mp3`;
  return process.env.NODE_ENV === 'development'
    ? [`/assets/jyutping/${syllable}.mp3`, cdn]
    : [cdn];
};

// The clip of one syllable, loading from its first address. One that does not
// load moves on to the next address; once none is left, the clip has failed.
const createClip = (syllable: string, playbackRate: number) => {
  const [first = '', ...fallbacks] = getSyllableAudioAddresses(syllable);
  const audio = new Audio(first);
  audio.preload = 'auto';
  audio.playbackRate = playbackRate;
  // Set only while the clip is wanted: from its turn until the playback stops
  let onFail: (() => void) | undefined;

  const start = () => {
    const address = audio.src;
    // Fails when the clip cannot load, or is paused before it starts. A clip
    // that has moved on to another address is not done yet.
    audio.play().catch(() => {
      if (audio.src === address) {
        onFail?.();
      }
    });
  };

  audio.addEventListener('error', () => {
    const next = fallbacks.shift();
    if (next === undefined) {
      onFail?.();
      return;
    }
    audio.src = next;
    audio.playbackRate = playbackRate;
    if (onFail) {
      start();
    }
  });

  return {
    audio,
    play: (whenFailed: () => void) => {
      onFail = whenFailed;
      start();
    },
    release: () => {
      onFail = undefined;
    },
  };
};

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

  if (!syllables.some(isRecorded)) {
    return null;
  }

  const { pauseMs, playbackRate } = MODE_OPTIONS[mode];
  // All of them start loading at once, so that each is ready in its turn
  const clips = syllables.map((syllable) =>
    isRecorded(syllable) ? createClip(syllable, playbackRate) : undefined,
  );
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
    clips.forEach((clip) => clip?.release());
    if (activePlayback === handle) {
      activePlayback = null;
    }
    onEnd?.();
  };

  const handle: ActivePlayback = { stop };
  activePlayback = handle;

  const playFrom = (index: number) => {
    if (isStopped || index >= clips.length) {
      stop();
      return;
    }
    onStep?.(index);
    const clip = clips[index];
    if (!clip) {
      timer = setTimeout(() => playFrom(index + 1), MISSING_PAUSE_MS);
      return;
    }
    playing = clip.audio;
    clip.audio.addEventListener(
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
    clip.play(stop);
  };

  playFrom(0);
  return handle;
};

// Plays the syllables of a phrase one after another. Each play stops whatever
// else is playing on the page and starts from its first syllable. A syllable
// with no recording is a short pause, and a clip that does not load ends the
// phrase quietly.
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
