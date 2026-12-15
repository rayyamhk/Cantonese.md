// The sound of each Jyutping syllable: one clip for each, read by 林璃蝶女士 for
// 粵典 words.hk and hosted in public/assets/jyutping/. A clip is filed under
// its syllable, so it always says that syllable, unlike a voice reading
// characters, which may guess.

// Between two syllables of a phrase, so that each is heard on its own
const PAUSE_MS = 100;

export const getSyllableAudioUrl = (syllable: string) =>
  `/assets/jyutping/${syllable}.mp3`;

// Plays the syllables of a phrase one after another. Each play starts the
// phrase again from its first syllable, and a clip that does not load ends
// the phrase quietly.
export const createPhrasePlayer = () => {
  let stopPlaying = () => {};

  const play = (syllables: string[]) => {
    stopPlaying();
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
    };
    const playFrom = (index: number) => {
      const clip = clips[index];
      if (isStopped || !clip) {
        return;
      }
      playing = clip;
      clip.addEventListener(
        'ended',
        () => {
          playing = undefined;
          timer = setTimeout(() => playFrom(index + 1), PAUSE_MS);
        },
        { once: true },
      );
      clip.addEventListener('error', stop, { once: true });
      // Fails when the clip cannot load, or is paused before it starts
      clip.play().catch(stop);
    };

    stopPlaying = stop;
    playFrom(0);
  };

  return { play, stop: () => stopPlaying() };
};
