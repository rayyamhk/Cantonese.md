import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSeenDialog } from './seenDialog';

const { hasSeen, markSeen, subscribe } = createSeenDialog('dialog-seen');

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('createSeenDialog', () => {
  it('should be unseen until marked, then seen', () => {
    expect(hasSeen()).toBe(false);

    markSeen();

    expect(hasSeen()).toBe(true);
  });

  it('should count as seen by a reader whose browser keeps an earlier key', () => {
    const dialog = createSeenDialog('another-seen', ['score', 'mistakes']);
    expect(dialog.hasSeen()).toBe(false);

    localStorage.setItem('mistakes', '{}');

    expect(dialog.hasSeen()).toBe(true);
    expect(hasSeen()).toBe(false);
  });

  it('should tell whoever listens once marked', () => {
    const onChange = vi.fn();
    const stop = subscribe(onChange);

    markSeen();
    stop();
    markSeen();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  // So that a reader whose browser keeps nothing is not shown it each visit
  it('should count as seen where storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Blocked');
    });

    expect(hasSeen()).toBe(true);
    expect(() => markSeen()).not.toThrow();
  });
});
