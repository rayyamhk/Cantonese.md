import { afterEach, describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { useBestScore } from '@/hooks/useBestScore';
import { createBestScore } from '@/lib/bestScore';
import { act, renderHook } from '../components/test-utils';

const KEY = 'test-best-score';
const store = createBestScore({ key: KEY, roundLength: 10 });

afterEach(() => {
  localStorage.clear();
});

describe('useBestScore', () => {
  it('should have none before a round is finished', () => {
    const { result } = renderHook(() => useBestScore(store));

    expect(result.current).toBeNull();
  });

  it('should give the best score saved', () => {
    localStorage.setItem(KEY, '7');
    const { result } = renderHook(() => useBestScore(store));

    expect(result.current).toBe(7);
  });

  it('should follow a new best score once it is saved', () => {
    const { result } = renderHook(() => useBestScore(store));

    act(() => {
      store.save(8);
    });

    expect(result.current).toBe(8);
  });

  // The server has no storage
  it('should have none in the page’s HTML', () => {
    localStorage.setItem(KEY, '7');
    const Score = () => String(useBestScore(store));

    expect(renderToString(createElement(Score))).toBe('null');
  });
});
