import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKeptValue } from '@/lib/keptValue';
import { act, renderHook } from '@/testing/test-utils';
import { useFirstVisitDialog } from './useFirstVisitDialog';

const KEY = 'dialog-seen';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('useFirstVisitDialog', () => {
  it('should open on a first visit, then stay closed once seen', () => {
    const first = renderHook(() => useFirstVisitDialog(KEY));
    expect(first.result.current.open).toBe(true);

    act(() => first.result.current.onOpenChange(false));

    expect(first.result.current.open).toBe(false);
    expect(localStorage.getItem(KEY)).toBe('1');
    first.unmount();

    const second = renderHook(() => useFirstVisitDialog(KEY));
    expect(second.result.current.open).toBe(false);
  });

  it('should stay closed for a reader whose browser keeps an earlier key', () => {
    localStorage.setItem('mistakes', '{}');

    const withEarlier = renderHook(() =>
      useFirstVisitDialog('another-seen', ['score', 'mistakes']),
    );
    const withoutEarlier = renderHook(() => useFirstVisitDialog(KEY));

    expect(withEarlier.result.current.open).toBe(false);
    expect(withoutEarlier.result.current.open).toBe(true);
  });

  it('should close when the key or an earlier key is written here or in another tab', () => {
    const { result } = renderHook(() =>
      useFirstVisitDialog(KEY, ['score', 'mistakes']),
    );
    expect(result.current.open).toBe(true);

    act(() => {
      createKeptValue('other').write('1');
      dispatchEvent(new StorageEvent('storage', { key: 'other' }));
    });
    expect(result.current.open).toBe(true);

    act(() => {
      createKeptValue('score').write('5');
    });
    expect(result.current.open).toBe(false);
  });

  it('should close when another tab writes an earlier key', () => {
    const { result } = renderHook(() =>
      useFirstVisitDialog(KEY, ['score', 'mistakes']),
    );
    expect(result.current.open).toBe(true);

    act(() => {
      localStorage.setItem('mistakes', '{}');
      dispatchEvent(new StorageEvent('storage', { key: 'mistakes' }));
    });

    expect(result.current.open).toBe(false);
  });

  it('should allow opening again after being closed', () => {
    localStorage.setItem(KEY, '1');
    const { result } = renderHook(() => useFirstVisitDialog(KEY));
    expect(result.current.open).toBe(false);

    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);

    act(() => result.current.onOpenChange(false));
    expect(result.current.open).toBe(false);
  });

  // So that a reader whose browser keeps nothing is not shown it each visit
  it('should stay closed where storage is blocked, yet still open on demand', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Blocked');
    });

    const { result } = renderHook(() => useFirstVisitDialog(KEY));
    expect(result.current.open).toBe(false);

    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);

    act(() => result.current.onOpenChange(false));
    expect(result.current.open).toBe(false);
  });

  it('should still close and reopen where storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Full');
    });

    const { result } = renderHook(() => useFirstVisitDialog(KEY));
    expect(result.current.open).toBe(true);

    act(() => result.current.onOpenChange(false));
    expect(result.current.open).toBe(false);

    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);
  });

  // Or it would flash for a reader who has been before
  it('should render closed on the server', () => {
    const Probe = () => {
      const { open } = useFirstVisitDialog(KEY);
      return <span>{String(open)}</span>;
    };

    expect(renderToString(<Probe />)).toContain('false');
  });
});
