import { describe, expect, it } from 'vitest';
import { mockScreenPosition } from '@/testing/mocks/screenPosition';
import { act, render, screen } from '@/testing/test-utils';
import { useIsNearScreen } from './useIsNearScreen';

const Watched = () => {
  const { ref, isNear } = useIsNearScreen();
  return <div ref={ref}>{isNear ? 'near' : 'far'}</div>;
};

describe('useIsNearScreen', () => {
  it('should wait until the element is near the screen', () => {
    const { move } = mockScreenPosition({ isNear: false });
    render(<Watched />);
    expect(screen.getByText('far')).toBeInTheDocument();

    act(() => move(true));

    expect(screen.getByText('near')).toBeInTheDocument();
  });

  it('should stay near once it has been, and stop watching', () => {
    const { move, watchedCount } = mockScreenPosition({ isNear: false });
    render(<Watched />);
    act(() => move(true));

    act(() => move(false));

    expect(screen.getByText('near')).toBeInTheDocument();
    expect(watchedCount()).toBe(0);
  });

  it('should stop watching once the element is gone', () => {
    const { watchedCount } = mockScreenPosition({ isNear: false });
    const { unmount } = render(<Watched />);
    expect(watchedCount()).toBe(1);

    unmount();

    expect(watchedCount()).toBe(0);
  });
});
