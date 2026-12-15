import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@/testing/test-utils';
import { useDailyPuzzle } from './useDailyPuzzle';

describe('useDailyPuzzle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime('2026-12-11T10:00:00+08:00');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    history.replaceState(null, '', '/');
  });

  it('should open the first day unfocused and advance on startNewDay', () => {
    const clearSaved = vi.fn();
    const { result } = renderHook(() =>
      useDailyPuzzle({
        openDay: (day) => ({ day, value: `puzzle:${day}` }),
        clearSaved,
        announceNewDay: (puzzle) => `new:${puzzle?.day ?? ''}`,
      }),
    );

    expect(result.current.opened).toEqual({
      day: '2026-12-11',
      value: 'puzzle:2026-12-11',
    });
    expect(result.current.boardKey).toBe('2026-12-11:0');
    expect(result.current.isFocused).toBe(false);
    expect(result.current.announcement).toBe('');

    vi.setSystemTime('2026-12-12T00:00:01+08:00');
    act(() => {
      result.current.startNewDay();
    });

    expect(clearSaved).not.toHaveBeenCalled();
    expect(result.current.opened).toEqual({
      day: '2026-12-12',
      value: 'puzzle:2026-12-12',
    });
    expect(result.current.boardKey).toBe('2026-12-12:0');
    expect(result.current.isFocused).toBe(true);
    expect(result.current.announcement).toBe('new:2026-12-12');
  });

  it('should clear saved state, bump boardKey, focus, and announce on replay', () => {
    const clearSaved = vi.fn();
    let count = 0;
    const { result } = renderHook(() =>
      useDailyPuzzle({
        openDay: (day) => ({ day, attempt: ++count }),
        clearSaved,
        announceNewDay: () => 'new',
        announceReplay: (puzzle) => `replay:${puzzle?.attempt ?? 0}`,
      }),
    );

    expect(result.current.opened).toEqual({ day: '2026-12-11', attempt: 1 });
    expect(result.current.boardKey).toBe('2026-12-11:0');

    act(() => {
      result.current.replay();
    });

    expect(clearSaved).toHaveBeenCalledTimes(1);
    expect(result.current.opened).toEqual({ day: '2026-12-11', attempt: 2 });
    expect(result.current.boardKey).toBe('2026-12-11:1');
    expect(result.current.isFocused).toBe(true);
    expect(result.current.announcement).toBe('replay:2');
  });
});
