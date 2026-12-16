import { audioAddresses } from '@/lib/addresses';
import type { Voice } from './syllablePlayer';

// The sound of each Jyutping syllable: one clip for each, read by 林璃蝶 for
// 粵典 words.hk and hosted at audioAddresses. A clip is filed under its
// syllable, so it always says that syllable, unlike a voice reading
// characters, which may guess.

// Where a syllable's clip is, in the order to try: the CDN, or in development
// first the copy in public/assets/jyutping/, which Git ignores, if there is one
export const getSyllableAudioAddresses = (syllable: string) => {
  const cdn = audioAddresses.clip(syllable);
  return process.env.NODE_ENV === 'development'
    ? [`/assets/jyutping/${syllable}.mp3`, cdn]
    : [cdn];
};

// What the clip voice needs of an audio element
export type ClipElement = Pick<
  HTMLAudioElement,
  'src' | 'preload' | 'playbackRate' | 'play' | 'pause' | 'addEventListener'
>;

// The clip of one syllable, loading from its first address. One that does not
// load moves on to the next address; once none is left, the clip has failed.
const createClip = (
  syllable: string,
  rate: number,
  createElement: (address: string) => ClipElement,
) => {
  const [first = '', ...fallbacks] = getSyllableAudioAddresses(syllable);
  const element = createElement(first);
  element.preload = 'auto';
  element.playbackRate = rate;
  // Set only while the clip is wanted: from its turn until it is stopped
  let wanted: { onEnd: () => void; onFail: () => void } | undefined;

  const start = () => {
    const address = element.src;
    // Fails when the clip cannot load, or is paused before it starts. A clip
    // that has moved on to another address is not done yet.
    element.play().catch(() => {
      if (element.src === address) {
        wanted?.onFail();
      }
    });
  };

  element.addEventListener('error', () => {
    const next = fallbacks.shift();
    if (next === undefined) {
      wanted?.onFail();
      return;
    }
    element.src = next;
    element.playbackRate = rate;
    if (wanted) {
      start();
    }
  });
  element.addEventListener('ended', () => {
    const said = wanted;
    wanted = undefined;
    said?.onEnd();
  });

  return {
    say: (onEnd: () => void, onFail: () => void) => {
      wanted = { onEnd, onFail };
      start();
    },
    // Pauses the clip if it is being said, and stops wanting it
    stop: () => {
      if (wanted) {
        element.pause();
      }
      wanted = undefined;
    },
  };
};

// How many clips load ahead of the one being said. A phrase can have hundreds,
// such as a converted paragraph, and the clips are short, so a few are ready in
// their turn, and nothing is downloaded that a reader stops before.
const CLIPS_AHEAD = 2;

// Says each syllable with its clip, made as the phrase reaches it, with the
// next few loading already. A clip that is said is let go.
export const createClipVoice = (
  createElement: (address: string) => ClipElement = (address) =>
    new Audio(address),
): Voice => ({
  prepare: (syllables, rate) => {
    const clips = new Map<number, ReturnType<typeof createClip>>();
    let isStopped = false;

    const load = (from: number) => {
      const last = Math.min(from + CLIPS_AHEAD, syllables.length - 1);
      for (let index = from; index <= last; index++) {
        if (!clips.has(index)) {
          clips.set(index, createClip(syllables[index]!, rate, createElement));
        }
      }
    };
    load(0);

    return {
      say: (index, onEnd, onFail) => {
        if (isStopped) {
          return;
        }
        load(index);
        for (const said of clips.keys()) {
          if (said < index) {
            clips.delete(said);
          }
        }
        clips.get(index)?.say(onEnd, onFail);
      },
      stop: () => {
        isStopped = true;
        clips.forEach((clip) => clip.stop());
        clips.clear();
      },
    };
  },
});
