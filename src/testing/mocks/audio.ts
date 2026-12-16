import { vi } from 'vitest';

// jsdom loads and plays no audio. Each clip played is recorded instead, and a
// test ends one, or makes it fail, as the browser would.
export const mockAudio = ({ fails = false } = {}) => {
  // A clip can move to another address, so each play keeps the one it used
  const played: {
    clip: HTMLMediaElement;
    address: string;
    playbackRate: number;
  }[] = [];
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    played.push({
      clip: this,
      address: this.getAttribute('src') ?? this.src,
      playbackRate: this.playbackRate,
    });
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
      played.map(
        ({ address }) => /\/([^/]+)\.mp3$/.exec(address)?.[1] ?? address,
      ),
    getAddresses: () => played.map(({ address }) => address),
    getPlaybackRates: () => played.map(({ playbackRate }) => playbackRate),
    // Ends the clip playing now
    end: () => played.at(-1)!.clip.dispatchEvent(new Event('ended')),
    // The clip playing now fails to load from its address
    fail: () => played.at(-1)!.clip.dispatchEvent(new Event('error')),
    pause,
  };
};
