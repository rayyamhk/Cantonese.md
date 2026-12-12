import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasSeenInstructions,
  markInstructionsSeen,
  subscribeToInstructions,
} from './ladderInstructions';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('the instructions seen', () => {
  it('should be unseen until marked, then seen', () => {
    expect(hasSeenInstructions()).toBe(false);

    markInstructionsSeen();

    expect(hasSeenInstructions()).toBe(true);
  });

  it('should tell whoever listens once marked', () => {
    const onChange = vi.fn();
    const stop = subscribeToInstructions(onChange);

    markInstructionsSeen();
    stop();
    markInstructionsSeen();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  // So that a reader whose browser keeps nothing is not shown them each visit
  it('should count as seen where storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Blocked');
    });

    expect(hasSeenInstructions()).toBe(true);
    expect(() => markInstructionsSeen()).not.toThrow();
  });
});
