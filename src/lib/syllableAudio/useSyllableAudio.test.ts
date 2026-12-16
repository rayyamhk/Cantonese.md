import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { mockVoice } from '@/testing/mocks/voice';
import { useSyllableAudio } from './useSyllableAudio';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// Lets the pause between two syllables go by
const pause = () => vi.advanceTimersByTime(100);

describe('useSyllableAudio', () => {
  it('should be playing until what it played ends, at each id in turn', () => {
    const voice = mockVoice();
    const { result } = renderHook(() => useSyllableAudio());

    expect(result.current.isPlaying()).toBe(false);

    act(() => {
      result.current.play(['si1', 'si2'], { ids: ['tone-1', 'tone-2'] });
    });
    expect(result.current.isPlaying()).toBe(true);
    expect(result.current.isPlaying('tone-1')).toBe(true);
    expect(result.current.isPlaying('tone-2')).toBe(false);

    act(() => {
      voice.end();
      pause();
    });
    expect(result.current.isPlaying('tone-1')).toBe(false);
    expect(result.current.isPlaying('tone-2')).toBe(true);

    act(() => {
      voice.end();
    });
    expect(result.current.isPlaying()).toBe(false);
  });

  it('should play at the pace it is given', () => {
    const voice = mockVoice();
    const { result } = renderHook(() => useSyllableAudio());

    act(() => {
      result.current.play(['si1'], { pace: 'sentence' });
    });

    expect(voice.getRates()).toEqual([1.25]);
  });

  it('should stop playing once another component on the page plays', () => {
    const voice = mockVoice();
    const first = renderHook(() => useSyllableAudio());
    const second = renderHook(() => useSyllableAudio());

    act(() => {
      first.result.current.play(['si1', 'si2']);
    });
    expect(first.result.current.isPlaying()).toBe(true);
    expect(second.result.current.isPlaying()).toBe(false);

    act(() => {
      second.result.current.play(['gaa1']);
    });
    expect(first.result.current.isPlaying()).toBe(false);
    expect(second.result.current.isPlaying()).toBe(true);
    expect(voice.getCutShort()).toEqual(['si1']);
  });

  it('should stop only what it played', () => {
    const voice = mockVoice();
    const first = renderHook(() => useSyllableAudio());
    const second = renderHook(() => useSyllableAudio());
    act(() => {
      first.result.current.play(['si1']);
    });
    act(() => {
      second.result.current.play(['si2']);
    });

    act(() => {
      first.result.current.stop();
    });
    expect(second.result.current.isPlaying()).toBe(true);

    act(() => {
      second.result.current.stop();
    });
    expect(second.result.current.isPlaying()).toBe(false);
    expect(voice.getCutShort()).toEqual(['si1', 'si2']);
  });

  it('should stop playback on unmount only if it played it', () => {
    const voice = mockVoice();
    const first = renderHook(() => useSyllableAudio());
    const second = renderHook(() => useSyllableAudio());

    act(() => {
      first.result.current.play(['si1']);
    });
    act(() => {
      second.result.current.play(['si2']);
    });
    expect(voice.getCutShort()).toEqual(['si1']);

    // First no longer plays, so unmounting it leaves second playing
    first.unmount();
    expect(voice.getCutShort()).toEqual(['si1']);
    expect(second.result.current.isPlaying()).toBe(true);

    // Second does, so unmounting it stops it
    second.unmount();
    expect(voice.getCutShort()).toEqual(['si1', 'si2']);
  });

  it('should stop playing when a syllable cannot be said', () => {
    const voice = mockVoice();
    const { result } = renderHook(() => useSyllableAudio());

    act(() => {
      result.current.play(['si1', 'si2']);
    });
    act(() => {
      voice.fail();
      vi.runAllTimers();
    });

    expect(result.current.isPlaying()).toBe(false);
    expect(voice.getSaid()).toEqual(['si1']);
  });
});
