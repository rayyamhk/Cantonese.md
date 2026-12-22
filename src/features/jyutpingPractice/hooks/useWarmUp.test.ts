import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@/testing/test-utils';
import { useWarmUp } from './useWarmUp';

describe('useWarmUp', () => {
  it('should play each move once, on the round that the last one left, and hand back what it says', () => {
    const { result } = renderHook(useWarmUp, { reactStrictMode: true });
    const { play } = result.current;
    const moves: ReturnType<typeof play>[] = [];

    // All before the page shows the first
    act(() => {
      moves.push(
        play({ type: 'revealAnswer' }),
        play({ type: 'moveOn' }),
        play({ type: 'typePiece', piece: 'z' }),
      );
    });

    expect(moves.map(({ focus }) => focus)).toEqual([
      { target: 'moveOn' },
      { target: 'field', index: 0 },
      undefined,
    ]);
    expect(result.current.round).toBe(moves.at(-1)!.round);
    expect(result.current.round).toMatchObject({
      phase: 'asking',
      asking: { syllables: [{ typed: 'z' }] },
      progress: { number: 2, answeredCount: 1 },
    });
  });
});
