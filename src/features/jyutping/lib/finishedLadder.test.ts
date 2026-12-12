import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFinishedDay, markFinished } from './finishedLadder';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('the day finished last', () => {
  it('should be none until one is finished, then the last', () => {
    expect(getFinishedDay()).toBeNull();

    markFinished('2026-12-11');
    markFinished('2026-12-12');

    expect(getFinishedDay()).toBe('2026-12-12');
    expect(localStorage).toHaveLength(1);
  });

  it('should be none where storage is blocked', () => {
    for (const method of ['getItem', 'setItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('Blocked');
      });
    }

    expect(() => markFinished('2026-12-11')).not.toThrow();
    expect(getFinishedDay()).toBeNull();
  });
});
