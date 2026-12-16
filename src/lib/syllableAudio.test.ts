import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { mockAudio } from '@/testing/mocks/audio';
import {
  createPhrasePlayer,
  getSyllableAudioAddresses,
  isRecorded,
  stopSyllableAudio,
  useSyllableAudio,
} from './syllableAudio';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  stopSyllableAudio();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

// Lets the pause between two syllables go by
const pause = () => vi.advanceTimersByTime(100);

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

describe('isRecorded', () => {
  it('should be true for a syllable with a clip, in the chart or not', () => {
    expect(isRecorded('aa5')).toBe(true);
    expect(isRecorded('gep3')).toBe(true);
  });

  it('should be false for a syllable with no clip, in the chart or not', () => {
    expect(isRecorded('bon2')).toBe(false);
    expect(isRecorded('meu1')).toBe(false);
  });

  it('should be false for what is not a syllable', () => {
    expect(isRecorded('aa')).toBe(false);
    expect(isRecorded('aa7')).toBe(false);
    expect(isRecorded('')).toBe(false);
  });
});

describe('createPhrasePlayer', () => {
  it('should play each syllable in turn, with a short pause between them', () => {
    const audio = mockAudio();
    const player = createPhrasePlayer();
    const steps: number[] = [];
    const onEnd = vi.fn();

    player.play(['ngan4', 'hong4'], {
      onStep: (index) => steps.push(index),
      onEnd,
    });
    expect(audio.getPlayed()).toEqual(['ngan4']);
    expect(steps).toEqual([0]);
    expect(onEnd).not.toHaveBeenCalled();

    audio.end();
    vi.advanceTimersByTime(99);
    expect(audio.getPlayed()).toEqual(['ngan4']);

    vi.advanceTimersByTime(1);
    expect(audio.getPlayed()).toEqual(['ngan4', 'hong4']);
    expect(steps).toEqual([0, 1]);

    audio.end();
    expect(onEnd).toHaveBeenCalledOnce();
    pause();
    expect(audio.getPlayed()).toEqual(['ngan4', 'hong4']);
  });

  it('should start again from the first syllable when played again', () => {
    const audio = mockAudio();
    const player = createPhrasePlayer();
    player.play(['jat1', 'ji6', 'saam1']);
    audio.end();
    pause();

    player.play(['jat1', 'ji6', 'saam1']);

    expect(audio.getPlayed()).toEqual(['jat1', 'ji6', 'jat1']);
    expect(audio.pause).toHaveBeenCalledOnce();
    audio.end();
    pause();
    expect(audio.getPlayed()).toEqual(['jat1', 'ji6', 'jat1', 'ji6']);
  });

  it('should stop another player on the same page when starting playback', () => {
    const audio = mockAudio();
    const first = createPhrasePlayer();
    const second = createPhrasePlayer();
    const firstEnded = vi.fn();

    first.play(['jat1', 'ji6'], { onEnd: firstEnded });
    second.play(['saam1']);

    expect(audio.pause).toHaveBeenCalledOnce();
    expect(firstEnded).toHaveBeenCalledOnce();
    expect(audio.getPlayed()).toEqual(['jat1', 'saam1']);

    // Stopping the interrupted player does not stop the new one
    first.stop();
    expect(audio.pause).toHaveBeenCalledOnce();
  });

  it('should play nothing more once stopped', () => {
    const audio = mockAudio();
    const player = createPhrasePlayer();
    player.play(['jat1', 'ji6']);

    player.stop();

    expect(audio.pause).toHaveBeenCalledOnce();
    audio.end();
    pause();
    expect(audio.getPlayed()).toEqual(['jat1']);
  });

  it('should not go on after the pause once stopped', () => {
    const audio = mockAudio();
    const player = createPhrasePlayer();
    player.play(['jat1', 'ji6']);
    audio.end();

    player.stop();
    pause();

    expect(audio.getPlayed()).toEqual(['jat1']);
  });

  it('should stop quietly when a clip does not load', async () => {
    const audio = mockAudio({ fails: true });
    const player = createPhrasePlayer();
    const onEnd = vi.fn();

    player.play(['jat1', 'ji6'], { onEnd });
    await vi.runAllTimersAsync();

    expect(audio.getPlayed()).toEqual(['jat1']);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('should play the clip on the CDN in development when the local one does not load', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const audio = mockAudio();
    const onEnd = vi.fn();

    createPhrasePlayer().play(['hong4'], { onEnd });
    audio.fail();

    expect(audio.getAddresses()).toEqual([
      '/assets/jyutping/hong4.mp3',
      'https://cdn.cantonese.md/jyutping/hong4.mp3',
    ]);
    expect(onEnd).not.toHaveBeenCalled();
    audio.end();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('should stop quietly in development when neither clip loads', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const audio = mockAudio();
    const onEnd = vi.fn();

    createPhrasePlayer().play(['hong4', 'kong2'], { onEnd });
    audio.fail();
    audio.fail();
    pause();

    expect(audio.getPlayed()).toEqual(['hong4', 'hong4']);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('should not move to the CDN once stopped', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const audio = mockAudio();
    const player = createPhrasePlayer();
    player.play(['hong4']);

    player.stop();
    audio.fail();

    expect(audio.getAddresses()).toEqual(['/assets/jyutping/hong4.mp3']);
  });

  // meu1 and bon2 have no recording
  it('should pause about a syllable long for a syllable with no recording, then go on', () => {
    const audio = mockAudio();
    const steps: number[] = [];

    createPhrasePlayer().play(['ngan4', 'meu1', 'hong4'], {
      mode: 'sentence',
      onStep: (index) => steps.push(index),
    });
    audio.end();
    expect(steps).toEqual([0, 1]);
    vi.advanceTimersByTime(399);
    expect(audio.getPlayed()).toEqual(['ngan4']);

    vi.advanceTimersByTime(1);
    expect(audio.getPlayed()).toEqual(['ngan4', 'hong4']);
    expect(steps).toEqual([0, 1, 2]);
  });

  it('should end after the pause when the last syllable has no recording', () => {
    const audio = mockAudio();
    const onEnd = vi.fn();

    createPhrasePlayer().play(['ngan4', 'meu1'], { mode: 'sentence', onEnd });
    audio.end();
    vi.advanceTimersByTime(399);
    expect(onEnd).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('should load no clip for a syllable with no recording', () => {
    mockAudio();
    const loaded = vi.spyOn(window, 'Audio');

    createPhrasePlayer().play(['meu1', 'hong4']);

    expect(loaded.mock.calls).toEqual([
      ['https://cdn.cantonese.md/jyutping/hong4.mp3'],
    ]);
  });

  it('should play nothing when no syllable has a recording', () => {
    const audio = mockAudio();

    createPhrasePlayer().play(['meu1', 'bon2']);
    vi.runAllTimers();

    expect(audio.getPlayed()).toEqual([]);
  });

  it('should play nothing for a phrase with no syllables', () => {
    const audio = mockAudio();

    createPhrasePlayer().play([]);

    expect(audio.getPlayed()).toEqual([]);
  });

  it('should play faster with no pause between syllables in sentence mode', () => {
    const audio = mockAudio();
    const player = createPhrasePlayer();
    const onEnd = vi.fn();

    player.play(['ngan4', 'hong4'], { mode: 'sentence', onEnd });
    expect(audio.getPlayed()).toEqual(['ngan4']);
    expect(audio.getPlaybackRates()).toEqual([1.25]);

    // Advances immediately without waiting for the 100ms character pause
    audio.end();
    expect(audio.getPlayed()).toEqual(['ngan4', 'hong4']);
    expect(audio.getPlaybackRates()).toEqual([1.25, 1.25]);

    audio.end();
    expect(onEnd).toHaveBeenCalledOnce();
  });
});

describe('useSyllableAudio', () => {
  it('should track the active playback key and syllable index until it ends', () => {
    const audio = mockAudio();
    const { result } = renderHook(() => useSyllableAudio());

    expect(result.current.playing).toBeNull();

    act(() => {
      result.current.play(['si1', 'si2'], 'tones');
    });
    expect(result.current.playing).toEqual({ key: 'tones', index: 0 });

    act(() => {
      audio.end();
      pause();
    });
    expect(result.current.playing).toEqual({ key: 'tones', index: 1 });

    act(() => {
      audio.end();
    });
    expect(result.current.playing).toBeNull();
  });

  it('should clear active state when interrupted by another hook on the page', () => {
    const audio = mockAudio();
    const first = renderHook(() => useSyllableAudio());
    const second = renderHook(() => useSyllableAudio());

    act(() => {
      first.result.current.play(['si1', 'si2'], 'board');
    });
    expect(first.result.current.playing).toEqual({ key: 'board', index: 0 });

    act(() => {
      second.result.current.play(['gaa1'], 'reference');
    });
    expect(first.result.current.playing).toBeNull();
    expect(second.result.current.playing).toEqual({
      key: 'reference',
      index: 0,
    });
    expect(audio.pause).toHaveBeenCalledOnce();
  });

  it('should stop playback on unmount only if this hook owns it', () => {
    const audio = mockAudio();
    const first = renderHook(() => useSyllableAudio());
    const second = renderHook(() => useSyllableAudio());

    act(() => {
      first.result.current.play(['si1'], 'first');
    });
    act(() => {
      second.result.current.play(['si2'], 'second');
    });
    expect(audio.pause).toHaveBeenCalledOnce();

    // First no longer owns playback, so unmounting it leaves second playing
    first.unmount();
    expect(audio.pause).toHaveBeenCalledOnce();
    expect(second.result.current.playing).toEqual({ key: 'second', index: 0 });

    // Second owns playback, so unmounting it pauses audio
    second.unmount();
    expect(audio.pause).toHaveBeenCalledTimes(2);
  });

  it('should clear active state when stopped or when a clip fails', async () => {
    const audio = mockAudio({ fails: true });
    const { result } = renderHook(() => useSyllableAudio());

    act(() => {
      result.current.play(['si1'], 'tone-1');
    });
    expect(result.current.playing).toEqual({ key: 'tone-1', index: 0 });

    await act(async () => {
      await vi.runAllTimersAsync();
    });
    expect(result.current.playing).toBeNull();
    expect(audio.getPlayed()).toEqual(['si1']);
  });
});
