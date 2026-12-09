import { describe, expect, it, vi } from 'vitest';
import { useFocusRequest } from '@/hooks/useFocusRequest';
import { act, renderHook } from '../components/test-utils';

type Target = 'field' | 'button';

const renderFocusRequest = (initial: Target | null = null) => {
  const focus = vi.fn<(target: Target) => void>();
  const hook = renderHook(
    ({ focus }) => useFocusRequest<Target>(initial, focus),
    { initialProps: { focus } },
  );
  return { ...hook, focus };
};

describe('useFocusRequest', () => {
  it('should move the focus where it starts, once the page shows', () => {
    const { focus } = renderFocusRequest('field');
    expect(focus.mock.calls).toEqual([['field']]);
  });

  it('should leave the focus alone without a place to start', () => {
    const { focus } = renderFocusRequest();
    expect(focus).not.toHaveBeenCalled();
  });

  it('should move the focus where a move asks for it', () => {
    const { result, focus } = renderFocusRequest();
    act(() => result.current('button'));
    expect(focus.mock.calls).toEqual([['button']]);
  });

  it('should move the focus only once the page shows what changed', () => {
    const { result, focus } = renderFocusRequest();
    // The page has not shown the move yet while it is asked for
    act(() => {
      result.current('field');
      expect(focus).not.toHaveBeenCalled();
    });
    expect(focus).toHaveBeenCalledOnce();
  });

  it('should move the focus again when asked twice for the same place', () => {
    const { result, focus } = renderFocusRequest();
    act(() => result.current('field'));
    act(() => result.current('field'));
    expect(focus.mock.calls).toEqual([['field'], ['field']]);
  });

  it('should move the focus only where the last of two requests asks', () => {
    const { result, focus } = renderFocusRequest();
    act(() => {
      result.current('field');
      result.current('button');
    });
    expect(focus.mock.calls).toEqual([['button']]);
  });

  it('should not move the focus again when the page shows anything else', () => {
    const { result, focus, rerender } = renderFocusRequest('field');
    act(() => result.current('button'));
    rerender({ focus });
    expect(focus.mock.calls).toEqual([['field'], ['button']]);
  });

  it('should move the focus the way the page shows it now', () => {
    const { result, focus, rerender } = renderFocusRequest();
    const laterFocus = vi.fn<(target: Target) => void>();
    rerender({ focus: laterFocus });
    act(() => result.current('button'));
    expect(focus).not.toHaveBeenCalled();
    expect(laterFocus.mock.calls).toEqual([['button']]);
  });
});
