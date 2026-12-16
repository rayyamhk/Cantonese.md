import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type ClipElement,
  createClipVoice,
  getSyllableAudioAddresses,
} from './clipVoice';

afterEach(() => {
  vi.unstubAllEnvs();
});

// Stands in for an audio element, which jsdom cannot load or play. A test
// ends a clip, or has its address fail to load, as the browser would.
class FakeClip extends EventTarget implements ClipElement {
  src: string;
  preload: ClipElement['preload'] = '';
  playbackRate = 1;
  // The address and rate of each time it was played
  played: { address: string; rate: number }[] = [];
  paused = 0;
  private loads: boolean;

  constructor(address: string, loads: boolean) {
    super();
    this.src = address;
    this.loads = loads;
  }

  play = () => {
    this.played.push({ address: this.src, rate: this.playbackRate });
    return this.loads
      ? Promise.resolve()
      : Promise.reject(new Error('The clip did not load'));
  };

  pause = () => {
    this.paused += 1;
  };

  end = () => this.dispatchEvent(new Event('ended'));
  failToLoad = () => this.dispatchEvent(new Event('error'));
}

const setUp = ({ loads = true } = {}) => {
  const clips: FakeClip[] = [];
  const voice = createClipVoice((address) => {
    const clip = new FakeClip(address, loads);
    clips.push(clip);
    return clip;
  });
  const onEnd = vi.fn();
  const onFail = vi.fn();
  return { clips, voice, onEnd, onFail };
};

describe('getSyllableAudioAddresses', () => {
  it('should be the clip filed under the syllable on cdn.cantonese.md', () => {
    expect(getSyllableAudioAddresses('hong4')).toEqual([
      'https://cdn.cantonese.md/jyutping/hong4.mp3',
    ]);
  });

  it('should try the local copy first in development', () => {
    vi.stubEnv('NODE_ENV', 'development');

    expect(getSyllableAudioAddresses('hong4')).toEqual([
      '/assets/jyutping/hong4.mp3',
      'https://cdn.cantonese.md/jyutping/hong4.mp3',
    ]);
  });
});

describe('createClipVoice', () => {
  it('should start loading every clip of a phrase at once, at its rate', () => {
    const { clips, voice } = setUp();

    voice.prepare(['ngan4', 'hong4'], 1.25);

    expect(
      clips.map(({ src, preload, playbackRate }) => ({
        src,
        preload,
        playbackRate,
      })),
    ).toEqual([
      {
        src: 'https://cdn.cantonese.md/jyutping/ngan4.mp3',
        preload: 'auto',
        playbackRate: 1.25,
      },
      {
        src: 'https://cdn.cantonese.md/jyutping/hong4.mp3',
        preload: 'auto',
        playbackRate: 1.25,
      },
    ]);
  });

  it('should play a syllable’s clip, and call back once it ends', () => {
    const { clips, voice, onEnd, onFail } = setUp();
    const utterance = voice.prepare(['ngan4', 'hong4'], 1);

    utterance.say(1, onEnd, onFail);

    expect(clips[0]!.played).toEqual([]);
    expect(clips[1]!.played).toHaveLength(1);
    expect(onEnd).not.toHaveBeenCalled();
    clips[1]!.end();
    expect(onEnd).toHaveBeenCalledOnce();
    expect(onFail).not.toHaveBeenCalled();
  });

  it('should fail when a clip does not load', async () => {
    const { voice, onEnd, onFail } = setUp({ loads: false });

    voice.prepare(['jat1'], 1).say(0, onEnd, onFail);
    await vi.waitFor(() => expect(onFail).toHaveBeenCalledOnce());

    expect(onEnd).not.toHaveBeenCalled();
  });

  it('should pause only the clip being said when stopped, and call back no more', () => {
    const { clips, voice, onEnd, onFail } = setUp();
    const utterance = voice.prepare(['jat1', 'ji6'], 1);
    utterance.say(0, onEnd, onFail);

    utterance.stop();
    clips[0]!.end();

    expect(clips.map(({ paused }) => paused)).toEqual([1, 0]);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('should pause no clip once said', () => {
    const { clips, voice, onEnd, onFail } = setUp();
    const utterance = voice.prepare(['jat1'], 1);
    utterance.say(0, onEnd, onFail);
    clips[0]!.end();

    utterance.stop();

    expect(clips[0]!.paused).toBe(0);
  });

  it('should play the clip on the CDN in development when the local one does not load', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { clips, voice, onEnd, onFail } = setUp();

    voice.prepare(['hong4'], 1.25).say(0, onEnd, onFail);
    clips[0]!.failToLoad();

    expect(clips[0]!.played).toEqual([
      { address: '/assets/jyutping/hong4.mp3', rate: 1.25 },
      { address: 'https://cdn.cantonese.md/jyutping/hong4.mp3', rate: 1.25 },
    ]);
    expect(onFail).not.toHaveBeenCalled();
    clips[0]!.end();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('should fail in development when neither clip loads', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { clips, voice, onEnd, onFail } = setUp();

    voice.prepare(['hong4'], 1).say(0, onEnd, onFail);
    clips[0]!.failToLoad();
    clips[0]!.failToLoad();

    expect(clips[0]!.played).toHaveLength(2);
    expect(onFail).toHaveBeenCalledOnce();
  });

  it('should not move to the CDN once stopped', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { clips, voice, onEnd, onFail } = setUp();
    const utterance = voice.prepare(['hong4'], 1);
    utterance.say(0, onEnd, onFail);

    utterance.stop();
    clips[0]!.failToLoad();

    expect(clips[0]!.played).toEqual([
      { address: '/assets/jyutping/hong4.mp3', rate: 1 },
    ]);
    expect(onFail).not.toHaveBeenCalled();
  });
});
