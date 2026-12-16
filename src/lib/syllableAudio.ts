import { useCallback, useEffect, useRef, useState } from 'react';

// The sound of each Jyutping syllable: one clip for each, read by 林璃蝶 for
// 粵典 words.hk and hosted in public/assets/jyutping/. A clip is filed under
// its syllable, so it always says that syllable, unlike a voice reading
// characters, which may guess.

// Between two syllables of a phrase, so that each is heard on its own
const PAUSE_MS = 100;

export const getSyllableAudioUrl = (syllable: string) =>
  `/assets/jyutping/${syllable}.mp3`;

export type Playback = {
  key: string;
  index: number;
};

type PlayCallbacks = {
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
  { onStep, onEnd }: PlayCallbacks = {},
): ActivePlayback | null => {
  activePlayback?.stop();

  if (syllables.length === 0) {
    return null;
  }

  // All of them start loading at once, so that each is ready in its turn
  const clips = syllables.map((syllable) => {
    const clip = new Audio(getSyllableAudioUrl(syllable));
    clip.preload = 'auto';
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
        timer = setTimeout(() => playFrom(index + 1), PAUSE_MS);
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

  const play = (syllables: string[], callbacks?: PlayCallbacks) => {
    let handle: ActivePlayback | null = null;
    handle = startPlayback(syllables, {
      onStep: callbacks?.onStep,
      onEnd: () => {
        if (owned === handle) {
          owned = null;
        }
        callbacks?.onEnd?.();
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
    (syllables: string[], key = '') => {
      const token = ++activeToken.current;
      if (syllables.length === 0) {
        player.stop();
        setPlaying(null);
        return;
      }
      player.play(syllables, {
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
