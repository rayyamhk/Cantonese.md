import { afterEach, describe, expect, it, vi } from 'vitest';
import { audioAddresses } from '@/lib/addresses';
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
  it('should be the clip filed under the syllable on the CDN', () => {
    expect(getSyllableAudioAddresses('hong4')).toEqual([
      audioAddresses.clip('hong4'),
    ]);
  });

  it('should try the local copy first in development', () => {
    vi.stubEnv('NODE_ENV', 'development');

    expect(getSyllableAudioAddresses('hong4')).toEqual([
      '/assets/jyutping/hong4.mp3',
      audioAddresses.clip('hong4'),
    ]);
  });
});

describe('createClipVoice', () => {
  it('should start loading the first clips of a phrase, at its rate', () => {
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
        src: audioAddresses.clip('ngan4'),
        preload: 'auto',
        playbackRate: 1.25,
      },
      {
        src: audioAddresses.clip('hong4'),
        preload: 'auto',
        playbackRate: 1.25,
      },
    ]);
  });

  it('should load only the next few clips of a long phrase', () => {
    const { clips, voice, onEnd, onFail } = setUp();
    const phrase = Array.from({ length: 500 }, () => 'jat1');

    const utterance = voice.prepare(phrase, 1);
    expect(clips).toHaveLength(3);

    utterance.say(0, onEnd, onFail);
    expect(clips).toHaveLength(3);
    clips[0]!.end();
    utterance.say(1, onEnd, onFail);
    expect(clips).toHaveLength(4);
    clips[1]!.end();
    utterance.say(2, onEnd, onFail);
    expect(clips).toHaveLength(5);
  });

  it('should play each clip from the one made for it as the phrase goes on', () => {
    const { clips, voice, onEnd, onFail } = setUp();
    const utterance = voice.prepare(['a1', 'b1', 'c1', 'd1', 'e1'], 1);

    for (const index of [0, 1, 2, 3, 4]) {
      utterance.say(index, onEnd, onFail);
      clips[index]!.end();
    }

    expect(clips.map(({ src }) => src)).toEqual(
      ['a1', 'b1', 'c1', 'd1', 'e1'].map(audioAddresses.clip),
    );
    expect(clips.map(({ played }) => played.length)).toEqual([1, 1, 1, 1, 1]);
  });

  it('should load no more clips once stopped', () => {
    const { clips, voice, onEnd, onFail } = setUp();
    const utterance = voice.prepare(['a1', 'b1', 'c1', 'd1', 'e1'], 1);
    utterance.say(0, onEnd, onFail);

    utterance.stop();
    utterance.say(1, onEnd, onFail);

    expect(clips).toHaveLength(3);
    expect(clips[1]!.played).toEqual([]);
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
      { address: audioAddresses.clip('hong4'), rate: 1.25 },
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
