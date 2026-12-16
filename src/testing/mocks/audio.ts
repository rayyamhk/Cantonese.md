import { vi } from 'vitest';

// jsdom loads and plays no audio. Each clip played is recorded instead, and a
// test ends one, or makes it fail, as the browser would.
export const mockAudio = ({ fails = false } = {}) => {
  const played: HTMLMediaElement[] = [];
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    played.push(this);
    return fails
      ? Promise.reject(new Error('The clip did not load'))
      : Promise.resolve();
  });
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {});

  return {
    // The syllable of each clip played, in turn
    getPlayed: () =>
      played.map(({ src }) => /\/([^/]+)\.mp3$/.exec(src)?.[1] ?? src),
    getAddresses: () =>
      played.map((clip) => clip.getAttribute('src') ?? clip.src),
    getPlaybackRates: () => played.map(({ playbackRate }) => playbackRate),
    // Ends the clip playing now
    end: () => played.at(-1)!.dispatchEvent(new Event('ended')),
    pause,
  };
};
