import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockAudio } from '@/testing/mocks/audio';
import { createPhrasePlayer, getSyllableAudioUrl } from './syllableAudio';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// Lets the pause between two syllables go by
const pause = () => vi.advanceTimersByTime(100);

describe('getSyllableAudioUrl', () => {
  it('should be the clip filed under the syllable in public/assets/jyutping', () => {
    expect(getSyllableAudioUrl('hong4')).toBe('/assets/jyutping/hong4.mp3');
  });
});

describe('createPhrasePlayer', () => {
  it('should play each syllable in turn, with a short pause between them', () => {
    const audio = mockAudio();
    const player = createPhrasePlayer();

    player.play(['ngan4', 'hong4']);
    expect(audio.getPlayed()).toEqual(['ngan4']);

    audio.end();
    vi.advanceTimersByTime(99);
    expect(audio.getPlayed()).toEqual(['ngan4']);

    vi.advanceTimersByTime(1);
    expect(audio.getPlayed()).toEqual(['ngan4', 'hong4']);

    audio.end();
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

    player.play(['jat1', 'ji6']);
    await vi.runAllTimersAsync();

    expect(audio.getPlayed()).toEqual(['jat1']);
  });

  it('should play nothing for a phrase with no syllables', () => {
    const audio = mockAudio();

    createPhrasePlayer().play([]);

    expect(audio.getPlayed()).toEqual([]);
  });
});
