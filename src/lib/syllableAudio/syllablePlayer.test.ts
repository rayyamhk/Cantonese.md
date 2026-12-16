import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryVoice } from '@/testing/mocks/voice';
import { createSyllablePlayer } from './syllablePlayer';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// Lets the pause between two syllables go by
const pause = () => vi.advanceTimersByTime(100);

const setUp = () => {
  const memory = createMemoryVoice();
  const player = createSyllablePlayer(memory.voice);
  const owner = {};
  // The index of the syllable playing now, or null once nothing plays
  const getIndex = () => player.getCurrent()?.index ?? null;
  return { memory, player, owner, getIndex };
};

describe('createSyllablePlayer', () => {
  it('should play each syllable in turn, with a short pause between them', () => {
    const { memory, player, owner, getIndex } = setUp();

    player.play(owner, ['ngan4', 'hong4']);
    expect(memory.getSaid()).toEqual(['ngan4']);
    expect(getIndex()).toBe(0);

    memory.end();
    vi.advanceTimersByTime(99);
    expect(memory.getSaid()).toEqual(['ngan4']);

    vi.advanceTimersByTime(1);
    expect(memory.getSaid()).toEqual(['ngan4', 'hong4']);
    expect(getIndex()).toBe(1);

    memory.end();
    expect(player.getCurrent()).toBeNull();
    pause();
    expect(memory.getSaid()).toEqual(['ngan4', 'hong4']);
  });

  it('should tell who started what is playing, and the id of its syllable', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, ['si1', 'si2'], { ids: ['tone-1', 'tone-2'] });
    expect(player.getCurrent()).toEqual({ owner, index: 0, id: 'tone-1' });

    memory.end();
    pause();
    expect(player.getCurrent()).toEqual({ owner, index: 1, id: 'tone-2' });
  });

  it('should let its listeners know each time what plays changes', () => {
    const { memory, player, owner } = setUp();
    const listener = vi.fn();
    player.subscribe(listener);

    player.play(owner, ['si1', 'si2']);
    memory.end();
    pause();
    memory.end();

    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('should start again from the first syllable when played again', () => {
    const { memory, player, owner } = setUp();
    player.play(owner, ['jat1', 'ji6', 'saam1']);
    memory.end();
    pause();

    player.play(owner, ['jat1', 'ji6', 'saam1']);

    expect(memory.getSaid()).toEqual(['jat1', 'ji6', 'jat1']);
    expect(memory.getCutShort()).toEqual(['ji6']);
    memory.end();
    pause();
    expect(memory.getSaid()).toEqual(['jat1', 'ji6', 'jat1', 'ji6']);
  });

  it('should stop what another started when it plays', () => {
    const { memory, player, owner } = setUp();
    const other = {};

    player.play(other, ['jat1', 'ji6']);
    player.play(owner, ['saam1']);

    expect(memory.getCutShort()).toEqual(['jat1']);
    expect(memory.getSaid()).toEqual(['jat1', 'saam1']);
    expect(player.getCurrent()?.owner).toBe(owner);

    // Stopping what the other started does not stop the new one
    player.stop(other);
    expect(memory.getCutShort()).toEqual(['jat1']);
    expect(player.getCurrent()?.owner).toBe(owner);

    player.stop();
    expect(memory.getCutShort()).toEqual(['jat1', 'saam1']);
  });

  it('should play nothing more once stopped', () => {
    const { memory, player, owner } = setUp();
    player.play(owner, ['jat1', 'ji6']);

    player.stop(owner);

    expect(memory.getCutShort()).toEqual(['jat1']);
    expect(player.getCurrent()).toBeNull();
    pause();
    expect(memory.getSaid()).toEqual(['jat1']);
  });

  it('should not go on after the pause once stopped', () => {
    const { memory, player, owner } = setUp();
    player.play(owner, ['jat1', 'ji6']);
    memory.end();

    player.stop(owner);
    pause();

    expect(memory.getSaid()).toEqual(['jat1']);
  });

  it('should stop quietly when a syllable cannot be said', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, ['jat1', 'ji6']);
    memory.fail();
    vi.runAllTimers();

    expect(memory.getSaid()).toEqual(['jat1']);
    expect(player.getCurrent()).toBeNull();
  });

  // meu1 and bon2 have no recording
  it('should pause about a syllable long for a syllable with no recording, then go on', () => {
    const { memory, player, owner, getIndex } = setUp();

    player.play(owner, ['ngan4', 'meu1', 'hong4'], { pace: 'sentence' });
    memory.end();
    expect(getIndex()).toBe(1);
    vi.advanceTimersByTime(399);
    expect(memory.getSaid()).toEqual(['ngan4']);

    vi.advanceTimersByTime(1);
    expect(memory.getSaid()).toEqual(['ngan4', 'hong4']);
    expect(getIndex()).toBe(2);
  });

  it('should end after the pause when the last syllable has no recording', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, ['ngan4', 'meu1'], { pace: 'sentence' });
    memory.end();
    vi.advanceTimersByTime(399);
    expect(player.getCurrent()).not.toBeNull();

    vi.advanceTimersByTime(1);
    expect(player.getCurrent()).toBeNull();
  });

  it('should ready no syllable with no recording', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, ['meu1', 'hong4']);

    expect(memory.getPrepared()).toEqual([['hong4']]);
  });

  it('should play nothing when no syllable has a recording', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, ['meu1', 'bon2']);
    vi.runAllTimers();

    expect(memory.getPrepared()).toEqual([]);
    expect(player.getCurrent()).toBeNull();
  });

  it('should play nothing for a phrase with no syllables', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, []);

    expect(memory.getPrepared()).toEqual([]);
    expect(player.getCurrent()).toBeNull();
  });

  it('should play faster with no pause between syllables at the pace of a sentence', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, ['ngan4', 'hong4'], { pace: 'sentence' });
    expect(memory.getRates()).toEqual([1.25]);

    // Goes on at once, without the pause between characters
    memory.end();
    expect(memory.getSaid()).toEqual(['ngan4', 'hong4']);
    expect(memory.getRates()).toEqual([1.25, 1.25]);

    memory.end();
    expect(player.getCurrent()).toBeNull();
  });

  it('should play at the rate it was read a syllable at a time', () => {
    const { memory, player, owner } = setUp();

    player.play(owner, ['ngan4']);

    expect(memory.getRates()).toEqual([1]);
  });

  it('should stop what is playing and play on with another voice', () => {
    const { memory, player, owner } = setUp();
    const next = createMemoryVoice();
    player.play(owner, ['jat1']);

    player.setVoice(next.voice);
    player.play(owner, ['ji6']);

    expect(memory.getCutShort()).toEqual(['jat1']);
    expect(memory.getSaid()).toEqual(['jat1']);
    expect(next.getSaid()).toEqual(['ji6']);
  });
});
